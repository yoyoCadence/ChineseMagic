"""Convert Gregorian civil date to calendrical inputs for the local Meihua tool."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from lunar_python import Solar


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

    # Use the selected local date. getYearZhi uses the lunar year rather than Li Chun.
    lunar = Solar.fromYmd(civil.year, civil.month, civil.day).getLunar()
    return {
        "civil": date_text.replace("T", " "),
        "timezone": zone.key,
        "lunarYear": lunar.getYear(),
        "yearBranch": lunar.getYearZhi(),
        "month": abs(lunar.getMonth()),
        "isLeap": lunar.getMonth() < 0,
        "day": lunar.getDay(),
        "hour": civil.hour,
        "ambiguous": first.utcoffset() != second.utcoffset(),
    }
