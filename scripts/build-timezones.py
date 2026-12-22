#!/usr/bin/env python3
"""從本機的 IANA 時區資料產生 dist/engine/timezones.js。

  python3 scripts/build-timezones.py

網站自己帶時區表，不用瀏覽器內建的，這樣每支手機、每個版本算出來都一樣。
只在新增時區，或某地改了時差規則時才需要重跑。
"""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

OUT = Path(__file__).resolve().parents[1] / "dist/engine/timezones.js"
SOURCE = Path("/usr/share/zoneinfo/tzdata.zi").read_text(encoding="utf-8").splitlines()
# 與 dist/forms.js 的選項相同
ZONES = ["Asia/Taipei", "Asia/Hong_Kong", "Asia/Shanghai", "Asia/Tokyo", "Asia/Singapore",
         "America/Los_Angeles", "America/New_York", "Europe/London", "UTC"]
# 網站接受 1900–2099 年，前後各多留一年給節氣與換算。
START, END = datetime(1899, 1, 1, tzinfo=timezone.utc), datetime(2101, 1, 1, tzinfo=timezone.utc)
STEP = timedelta(hours=6)


def seconds(text):
    """IANA 的 -4:56:2 這類寫法換成秒"""
    parts = [int(part) for part in text.lstrip("-").split(":")] + [0, 0]
    return (-1 if text.startswith("-") else 1) * (parts[0] * 3600 + parts[1] * 60 + parts[2])


def standard_offset(name):
    """實施夏令時期間的標準時差，取自 IANA 的 Zone 規則。

    Python 的 dst() 是由前後時差推測的，香港 1941 年 10 至 12 月會得到 -30 分（應為 +30），
    倫敦的雙重夏令時會得到 60 分（應為 120），時辰因此差一小時，所以不能用它。
    """
    start = next((i for i, line in enumerate(SOURCE) if line.startswith(f"Z {name} ")), None)
    if start is None:
        return None
    rows = [SOURCE[start].split()[2:]]
    for line in SOURCE[start + 1:]:
        if not (line[0].isdigit() or line[0] == "-"):
            break
        rows.append(line.split())
    found = {seconds(row[0]) for row in rows if row[1] != "-"}
    assert len(found) <= 1, f"{name} 的夏令時期間有多個標準時差 {found}，要改成分段處理"
    return found.pop() if found else None


def state(moment, zone, standard):
    local = moment.astimezone(zone)
    offset = int(local.utcoffset().total_seconds())
    saving = offset - standard if local.dst() else 0
    assert saving >= 0, f"{zone} {moment} 的夏令時是負的"
    return offset, saving


def transitions(name):
    """[從這個 UTC 秒數起, 與 UTC 的差（秒）, 其中夏令時占幾秒]"""
    zone, at, standard = ZoneInfo(name), START, standard_offset(name)
    current = state(at, zone, standard)
    rows = [[int(at.timestamp()), *current]]
    while at < END:
        later = at + STEP
        found = state(later, zone, standard)
        if found != current:
            low, high = at, later
            while high - low > timedelta(seconds=1):
                middle = low + timedelta(seconds=(high - low).total_seconds() // 2)
                low, high = (middle, high) if state(middle, zone, standard) == current else (low, middle)
            current = state(high, zone, standard)
            rows.append([int(high.timestamp()), *current])
            assert current == found, f"{name} {high}：6 小時內變動兩次，請縮短 STEP"
        at = later
    return rows


def main():
    version = SOURCE[0].removeprefix("# version ").strip()
    body = ",\n".join(f"  {json.dumps(name)}: {json.dumps(transitions(name), separators=(',', ':'))}" for name in ZONES)
    OUT.write_text(f"""/* 由 scripts/build-timezones.py 依 IANA 時區資料 {version} 產生，請勿手改。
   每列是 [從這個 UTC 秒數起, 與 UTC 的差（秒）, 其中夏令時占幾秒]，涵蓋 {START.year} 至 {END.year - 1} 年。 */
export const range = [{int(START.timestamp())}, {int(END.timestamp())}];
export const zones = {{
{body}
}};
""", encoding="utf-8")
    print(f"已寫入 {OUT.name}，IANA {version}")


if __name__ == "__main__":
    main()
