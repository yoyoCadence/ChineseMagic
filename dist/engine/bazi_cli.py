#!/usr/bin/env python3
"""四柱八字确定性排盘脚本。

历法、四柱、藏干、十神、大运由 lunar_python 计算；口径见输出的 ruleset 字段，
藏干与十神规则对应 references/tiangan-dizhi.md。模型只读脚本输出做解读，不手排。
"""
from __future__ import annotations

from calendar import monthrange
from datetime import datetime, timedelta, timezone
from typing import Any

from lunar_python import EightChar, Lunar, Solar

from calendar_core import (
    SplitLunar,
    apply_true_solar_time,
    clock_warnings,
    get_zone,
    hour_boundary_warning,
    parse_datetime_string,
    parse_gender,
    payload_timezone,
    physical_lunar,
    run_cli,
    table_time_to_zone,
    validate_leap_month,
)

DEFAULT_RULESET = "bazi-ziping-v1"
STEMS = "甲乙丙丁戊己庚辛壬癸"
BRANCHES = "子丑寅卯辰巳午未申酉戌亥"
STEM_WUXING = "木木火火土土金金水水"

# lunar_python EightChar 的 sect：1 = 23:00 起日柱取次日；2 = 夜子时，日柱仍取当日
LATE_ZI_RULES = {
    "next_day": (1, "23:00 起换日，日柱取次日（早晚子不分），与本仓库紫微斗数、奇门遁甲脚本口径相同（用户口径为 23 点换日时使用）"),
    "same_day": (2, "夜子时（默认）：23:00-00:00 日柱仍取当日，时柱按次日日干起子时"),
}
MISSING_TIME = "缺少出生时间：八字时柱需要出生时辰，请先向用户确认"
JIE_WARNING_HOURS = 24
PILLAR_KEYS = ("year", "month", "day", "time")


def normalize_input(payload: dict[str, Any]) -> dict[str, Any]:
    calendar_type = str(payload.get("calendar_type") or "solar").strip().lower()
    raw_input = payload.get("birth_time")
    if raw_input in (None, ""):
        raise ValueError("缺少 birth_time")

    if isinstance(raw_input, dict):
        if "hour" not in raw_input:
            raise ValueError(MISSING_TIME)
        raw = {key: int(raw_input.get(key, 0)) for key in ("year", "month", "day", "hour", "minute")}
        is_leap = bool(raw_input.get("is_leap_month", False))
    else:
        raw = parse_datetime_string(str(raw_input), MISSING_TIME)
        is_leap = bool(payload.get("is_leap_month", False))

    if not (0 <= raw["hour"] <= 23 and 0 <= raw["minute"] <= 59):
        raise ValueError("出生时间超出范围，小时应为 0-23，分钟 0-59")

    if calendar_type == "solar":
        civil = datetime(raw["year"], raw["month"], raw["day"], raw["hour"], raw["minute"])
    elif calendar_type == "lunar":
        if is_leap:
            validate_leap_month(raw["year"], raw["month"])
        month = -raw["month"] if is_leap else raw["month"]
        civil = to_datetime(Lunar.fromYmdHms(raw["year"], month, raw["day"], raw["hour"], raw["minute"], 0).getSolar())
    else:
        raise ValueError(f"不支持的 calendar_type: {calendar_type}（只接受 solar 或 lunar）")

    late_zi_rule = payload.get("late_zi_rule") or "same_day"
    if late_zi_rule not in LATE_ZI_RULES:
        raise ValueError(f"late_zi_rule 只接受 {sorted(LATE_ZI_RULES)}")

    birth, true_solar = apply_true_solar_time(payload, civil)
    return {
        "calendar_type": calendar_type,
        "original_birth_time": raw_input,
        "civil": civil,
        "birth": birth,
        "true_solar_time": true_solar,
        "gender": parse_gender(payload.get("gender"), "性别决定大运顺逆"),
        "late_zi_rule": late_zi_rule,
    }


def to_datetime(solar: Solar) -> datetime:
    return datetime(solar.getYear(), solar.getMonth(), solar.getDay(), solar.getHour(), solar.getMinute(), solar.getSecond())


def dayun_start(civil: datetime, minutes: int) -> tuple[dict[str, Any], datetime]:
    """搖個籤修改：出生到节的分钟数折成起运时间，并从当地出生时刻起算交运日。

    三天折一年，等于 4320 分 1 年、360 分 1 个月、12 分 1 天、1 分 2 小时。
    """
    years, rest = divmod(minutes, 4320)
    months, rest = divmod(rest, 360)
    days, rest = divmod(rest, 12)
    month_index = civil.month - 1 + months
    year, month = civil.year + years + month_index // 12, month_index % 12 + 1
    day = min(civil.day, monthrange(year, month)[1])
    at = civil.replace(year=year, month=month, day=day) + timedelta(days=days, hours=rest * 2)
    return {"years": years, "months": months, "days": days, "hours": rest * 2,
            "solar_date": at.date().isoformat(), "precision": "minute"}, at


def build_pillar(eight_char: Any, key: str) -> dict[str, Any]:
    prefix = key.capitalize()

    def get(name: str) -> Any:
        return getattr(eight_char, f"get{prefix}{name}")()

    gan = get("Gan")
    wuxing = get("WuXing")
    hide_gan = get("HideGan")
    return {
        "ganzhi": getattr(eight_char, f"get{prefix}")(),
        "gan": gan,
        "zhi": get("Zhi"),
        "gan_wuxing": wuxing[0],
        "zhi_wuxing": wuxing[1],
        "gan_yinyang": "阳" if STEMS.index(gan) % 2 == 0 else "阴",
        "shishen_gan": get("ShiShenGan"),
        "hide_gan": [{"gan": g, "shishen": s} for g, s in zip(hide_gan, get("ShiShenZhi"))],
        "nayin": get("NaYin"),
        "dishi": get("DiShi"),
        "xun": get("Xun"),
        "xunkong": get("XunKong"),
    }


def build_output(payload: dict[str, Any]) -> dict[str, Any]:
    info = normalize_input(payload)
    birth = info["birth"]
    zone_name = payload_timezone(payload)
    lunar = Solar.fromYmdHms(birth.year, birth.month, birth.day, birth.hour, birth.minute, birth.second).getLunar()
    # 搖個籤修改：年柱、月柱、起运与节气距离取出生瞬间（换成 UTC+8 节气表），日柱、时柱取当地排盘时间。
    physical = physical_lunar(info["civil"], zone_name)
    sect, late_zi_text = LATE_ZI_RULES[info["late_zi_rule"]]
    eight_char = EightChar.fromLunar(SplitLunar(lunar, physical))
    eight_char.setSect(sect)
    pillars = {key: build_pillar(eight_char, key) for key in PILLAR_KEYS}
    yun_chart = physical.getEightChar()
    yun_chart.setSect(sect)

    boundary = hour_boundary_warning(birth.hour, birth.minute, "时柱会改变")
    warnings = ([boundary] if boundary else []) + clock_warnings(payload, info["civil"])
    day_rollover = birth.hour == 23 and info["late_zi_rule"] == "next_day"
    if day_rollover:
        warnings.append("出生于 23 点后，已按次日排日柱；若用户既定口径为夜子时，请改用 late_zi_rule=same_day 重排。")
    elif birth.hour == 23:
        warnings.append("出生于 23 点后，按夜子时口径日柱仍取当日、时柱按次日日干起子时；若用户口径为 23 点换日，请改用 late_zi_rule=next_day 重排。")
    if physical.getYearGanIndexExact() != (birth.year - 4) % 10:
        warnings.append(f"出生于 {birth.year} 年立春前，年柱属上一年；大运与流年的虚岁按公历年计，比按立春/农历年算的虚岁少 1 岁，向用户报年龄时请说明。")

    prev_jie, next_jie = physical.getPrevJie(), physical.getNextJie()
    # 先换成 UTC 再相减：同一时区的两个时间直接相减会忽略夏令时，跨过切换日就差 1 小时。
    instant = info["civil"].replace(tzinfo=get_zone(zone_name), fold=0).astimezone(timezone.utc)
    jie_info, jie_minutes = {}, {}
    for label, jie in (("prev_jie", prev_jie), ("next_jie", next_jie)):
        jie_at = table_time_to_zone(jie.getSolar(), zone_name)
        jie_time = jie_at.replace(tzinfo=None)
        jie_info[label] = {"name": jie.getName(), "time": jie_time.isoformat(sep=" ")}
        seconds = abs((jie_at.astimezone(timezone.utc) - instant).total_seconds())
        jie_minutes[label] = int(seconds // 60)
        hours = seconds / 3600
        if hours < JIE_WARNING_HOURS:
            pillar = "年柱与月柱" if jie.getName() == "立春" else "月柱"
            warnings.append(f"出生时间距节气 {jie.getName()}（{jie_time:%Y-%m-%d %H:%M}）仅 {hours:.1f} 小时，出生时间有误差时{pillar}可能改变，请向用户确认准确时间。")

    # 搖個籤修改：lunar_python 只用来取大运顺逆与干支。它以 UTC+8 的年份算虚岁，海外跨年时会差一岁，
    # 因此交运日、年份与虚岁都从当地出生日期另算。
    yun = yun_chart.getYun(1 if info["gender"] == "男" else 0)
    start, start_at = dayun_start(info["civil"], jie_minutes["next_jie" if yun.isForward() else "prev_jie"])
    birth_year = info["civil"].year
    periods = []
    for da_yun in yun.getDaYun():
        index = da_yun.getIndex()
        first = start_at.year + (index - 1) * 10 if index else birth_year
        last = first + 9 if index else start_at.year - 1
        periods.append({
            "index": index,
            # 交运前以月柱干支为大运（references/prompt-template.md 排运规则）
            "ganzhi": da_yun.getGanZhi() or pillars["month"]["ganzhi"],
            "start_age": first - birth_year + 1,
            "end_age": last - birth_year + 1,
            "start_year": first,
            "end_year": last,
        })

    output: dict[str, Any] = {
        "normalized_input": {
            "calendar_type": info["calendar_type"],
            "original_birth_time": info["original_birth_time"],
            "civil_solar_datetime": info["civil"].isoformat(sep=" ", timespec="minutes"),
            "true_solar_time": info["true_solar_time"],
            "gender": info["gender"],
            "late_zi_rule": info["late_zi_rule"],
        },
        "ruleset": {
            "id": str(payload.get("ruleset") or DEFAULT_RULESET),
            "source": "references/tiangan-dizhi.md；历法与四柱由 lunar_python 计算",
            "year_rule": "以立春交节时刻换年。节气表为 UTC+8，按出生的实际瞬间比较（不受真太阳时与夏令时影响）。",
            "month_rule": "以十二节交节时刻换月，月干按年上起月法。节气交接按实际瞬间判断，交节时间以所选时区显示。",
            "late_zi_rule": late_zi_text,
            "yun_rule": "阳年男、阴年女顺排，阴年男、阳年女逆排；起运时间 = 出生至下一个（顺）或上一个（逆）节的实际分钟数，依三天折一年换算（6 小时 1 个月、12 分钟 1 天、1 分钟 2 小时），交运日从当地出生时刻起算。",
            "age_rule": "虚岁 = 公历年 − 出生地公历年 + 1（立春前出生者比农历虚岁少 1）；交运前以月柱为大运；流年 query_year 为公历年，流年干支取该年立春后的干支。",
            "time_rule": "按真太阳时排盘（经度时差 + 均时差，见 normalized_input.true_solar_time）。" if info["true_solar_time"] else "按输入时区的标准时间排时辰（夏令时已扣回），未做真太阳时校正。",
        },
        "calendar": {
            "lunar_text": f"{lunar.getYearInGanZhi()}年{lunar.getMonthInChinese()}月{lunar.getDayInChinese()} {lunar.getTimeZhi()}时",
            "day_rollover_applied": day_rollover,
            **jie_info,
        },
        "day_master": {
            "gan": pillars["day"]["gan"],
            "wuxing": STEM_WUXING[STEMS.index(pillars["day"]["gan"])],
            "yinyang": pillars["day"]["gan_yinyang"],
        },
        "pillars": pillars,
        "dayun": {
            "direction": "顺排" if yun.isForward() else "逆排",
            "start": start,
            "periods": periods,
        },
        "warnings": warnings,
    }

    query_year = payload.get("query_year")
    if query_year not in (None, ""):
        query_year = int(query_year)
        period = next((p for p in periods if p["start_year"] <= query_year <= p["end_year"]), None)
        if period is None:
            raise ValueError(f"query_year {query_year} 不在大运范围 {periods[0]['start_year']}-{periods[-1]['end_year']} 内")
        output["liunian"] = {
            "year": query_year,
            "ganzhi": STEMS[(query_year - 4) % 10] + BRANCHES[(query_year - 4) % 12],
            "age": query_year - birth_year + 1,
            "dayun_ganzhi": period["ganzhi"],
        }
    return output


def main() -> int:
    return run_cli(build_output, "Compute a structured bazi chart payload.")


if __name__ == "__main__":
    raise SystemExit(main())
