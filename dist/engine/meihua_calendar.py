"""Convert Gregorian civil date to calendrical inputs for the local Meihua tool."""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from lunar_python import Solar


def lunar_fields(day):
    # getYearZhi uses the lunar year (正月初一), not Li Chun.
    lunar = Solar.fromYmd(day.year, day.month, day.day).getLunar()
    return {
        "lunarYear": lunar.getYear(),
        "yearBranch": lunar.getYearZhi(),
        "month": abs(lunar.getMonth()),
        "isLeap": lunar.getMonth() < 0,
        "day": lunar.getDay(),
    }


def build_output(payload):
    date_text = payload["civil"]
    civil = datetime.strptime(date_text, "%Y-%m-%dT%H:%M")
    if not 1900 <= civil.year <= 2099 or civil.isoformat(timespec="minutes") != date_text:
        raise ValueError("請輸入 1900 至 2099 年的有效當地日期與時間。")
    zone = ZoneInfo(payload["timezone"])
    first = civil.replace(tzinfo=zone, fold=0)
    second = civil.replace(tzinfo=zone, fold=1)
    if first.astimezone(timezone.utc).astimezone(zone).replace(tzinfo=None) != civil:
        raise ValueError("所選時區的這個鐘錶時間不存在，請檢查夏令時與輸入。")

    # 時辰屬太陽時。夏令時鐘錶時間先扣回標準時間，再取日期與時辰。
    dst = first.dst() or timedelta(0)
    standard = civil - dst
    output = {
        "civil": date_text.replace("T", " "),
        "timezone": zone.key,
        **lunar_fields(standard.date()),
        "hour": standard.hour,
        "ambiguous": first.utcoffset() != second.utcoffset(),
        "dstMinutes": int(dst.total_seconds() // 60),
        "standard": standard.strftime("%Y-%m-%d %H:%M"),
    }
    if standard.hour == 23:
        # 本站午夜換日。另附子初（23 時）換日的次日曆日，供結果頁提示兩種口徑。
        output["nextDay"] = lunar_fields((standard + timedelta(days=1)).date())
    return output
