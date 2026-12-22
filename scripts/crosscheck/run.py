#!/usr/bin/env python3
"""拿獨立來源交叉驗證三套排盤核心。用法與口徑見 docs/engine-verification.md。

  python scripts/crosscheck/run.py --count 600 --seed 7   隨機比對
  python scripts/crosscheck/run.py --write                重寫 tests/engine-crosscheck.json
"""
import argparse
import json
import random
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / "dist/engine")]

import bazi_cli
import expected
import project
import qimen_cli
import ziwei_cli

# 與 dist/forms.js 的選項、scripts/build.py 打包的時區相同
ZONES = ["Asia/Taipei", "Asia/Hong_Kong", "Asia/Shanghai", "Asia/Tokyo", "Asia/Singapore",
         "America/Los_Angeles", "America/New_York", "Europe/London", "UTC"]
ENGINES = {"bazi": bazi_cli, "qimen": qimen_cli, "ziwei": ziwei_cli}


def exists(local, zone):
    """略過夏令時撥快時不存在的鐘錶時間。"""
    aware = local.replace(tzinfo=expected.ZoneInfo(zone))
    utc = expected.ZoneInfo("UTC")
    return aware.astimezone(utc).astimezone(aware.tzinfo).replace(tzinfo=None) == local


def sample(rng, near_term):
    """一個當地鐘錶時間。near_term 時落在交節前後 8 分鐘到 5 小時。"""
    while True:
        zone = rng.choice(ZONES)
        if near_term:
            year = rng.randrange(1905, 2095)
            moment = rng.choice([t for t, _ in expected.terms(year) if t.year == year])
            moment += timedelta(minutes=rng.choice([-300, -8, 8, 300]))
            utc = (moment - timedelta(hours=8)).replace(tzinfo=expected.ZoneInfo("UTC"))
            local = utc.astimezone(expected.ZoneInfo(zone)).replace(tzinfo=None)
        else:
            local = datetime(1905, 1, 1) + timedelta(minutes=rng.randrange(190 * 525949))
        local = local.replace(second=0, microsecond=0)
        if exists(local, zone):
            return local, zone


def build(kind, rng, near_term):
    local, zone = sample(rng, near_term)
    clock, location = local.strftime("%Y-%m-%d %H:%M"), {"timezone": zone}
    if kind == "qimen":
        return {"time_input": clock, "location": location}, expected.qimen(local, zone)
    gender = rng.choice("男女")
    payload = {"calendar_type": "solar", "birth_time": clock, "gender": gender, "location": location}
    if kind == "bazi":
        return payload, expected.bazi(local, zone, gender)
    standard = expected.clocks(local, zone)[1]
    index = 12 if standard.hour == 23 else (standard.hour + 1) // 2
    return payload, {"date": standard.strftime("%Y-%m-%d"), "timeIndex": index, "gender": gender}


def fill_ziwei(cases):
    pending = [case for case in cases if case["kind"] == "ziwei"]
    if not pending:
        return
    done = subprocess.run(["node", str(HERE / "ziwei-expected.cjs")], input=json.dumps([c["expected"] for c in pending]),
                          capture_output=True, text=True, check=True)
    for case, chart in zip(pending, json.loads(done.stdout)):
        for palace in chart["palaces"].values():
            for stars in palace[1:4]:
                stars.sort()
        chart["palaces"] = {branch: chart["palaces"][branch] for branch in expected.ZHI}
        case["expected"] = chart


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--count", type=int, default=300, help="每套核心比對幾張")
    parser.add_argument("--seed", type=int, default=20261222)
    parser.add_argument("--kinds", nargs="+", default=list(ENGINES), choices=list(ENGINES))
    parser.add_argument("--write", action="store_true", help="寫入固定案例，每套核心 24 張")
    args = parser.parse_args()
    rng, count = random.Random(args.seed), 24 if args.write else args.count
    cases = []
    for kind in args.kinds:
        for i in range(count):
            payload, wanted = build(kind, rng, near_term=i % 3 == 0)
            cases.append({"kind": kind, "input": payload, "expected": wanted})
    fill_ziwei(cases)

    failures = 0
    for case in cases:
        actual = project.project(case["kind"], ENGINES[case["kind"]].build_output(case["input"]))
        wrong = [key for key, value in case["expected"].items()
                 if (actual[key] not in value if key == "start" else actual[key] != value)]  # start 是可接受的清單
        if wrong:
            failures += 1
            if failures <= 10:
                print(case["kind"], json.dumps(case["input"], ensure_ascii=False))
                for key in wrong:
                    print(f"  {key}\n    本站 {actual[key]}\n    獨立 {case['expected'][key]}")
    print(f"{len(cases)} 張盤，{failures} 張不一致")
    if failures:
        return 1
    if args.write:
        lines = ",\n".join(json.dumps(case, ensure_ascii=False, separators=(",", ":")) for case in cases)
        (ROOT / "tests/engine-crosscheck.json").write_text(f"[\n{lines}\n]\n", encoding="utf-8")
        print("已寫入 tests/engine-crosscheck.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
