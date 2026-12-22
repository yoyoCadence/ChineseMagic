"""八字與奇門的獨立期望值。

節氣瞬間取自 sxtwl（壽星萬年曆演算法），其餘依口訣另寫公式。
刻意不使用 dist/engine 或 lunar-javascript，否則就變成自己驗自己。
"""
from bisect import bisect_right
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from zoneinfo import ZoneInfo

import sxtwl

GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIEQI = ("冬至 小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 "
         "夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪").split()
LICHUN = 3
# 冬至起，每節氣上、中、下元局數。前十二陽遁，後十二陰遁。
JU = ("174 285 396 852 963 174 396 417 528 417 528 639 "
      "936 825 714 258 147 936 714 693 582 693 582 471").split()
HIDDEN = dict(zip(ZHI, "癸 己癸辛 甲丙戊 乙 戊乙癸 丙庚戊 丁己 己丁乙 庚壬戊 辛 戊辛丁 壬甲".split()))
NAYIN = ("海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 "
         "泉中水 屋上土 霹雳火 松柏木 长流水 沙中金 山下火 平地木 壁上土 金箔金 "
         "覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水").split()
STAGES = "长生 沐浴 冠带 临官 帝旺 衰 病 死 墓 绝 胎 养".split()
BIRTHPLACE = dict(zip(GAN, "亥午寅酉寅酉巳子申卯"))  # 長生所在，陽干順行、陰干逆行
RING = (1, 8, 3, 4, 9, 2, 7, 6)
STARS = "天蓬 天任 天冲 天辅 天英 天芮 天柱 天心".split()  # 依 RING 的本宮
DOORS = "休门 生门 伤门 杜门 景门 死门 惊门 开门".split()
GODS = "值符 螣蛇 太阴 六合 白虎 玄武 九地 九天".split()


@lru_cache(maxsize=None)
def terms(year):
    """(UTC+8 時刻, 節氣序) 由早到晚，涵蓋前後各一年。"""
    found = set()
    for y in (year - 1, year, year + 1):
        for item in sxtwl.getJieQiByYear(y):
            t = sxtwl.JD2DD(item.jd)
            moment = datetime(int(t.Y), int(t.M), int(t.D), int(t.h), int(t.m)) + timedelta(seconds=float(t.s))
            found.add((moment, item.jqIndex))
    return sorted(found)


# 各地實施夏令時那些年的標準時差（小時）。不用 dst() 的數值：Python 是推測的，
# 香港 1941 年冬令時會得到 -30 分，倫敦雙重夏令時會得到 60 分，都差了一小時。
STANDARD = {"Asia/Taipei": 8, "Asia/Hong_Kong": 8, "Asia/Shanghai": 8, "Asia/Tokyo": 9, "Asia/Singapore": 7,
            "America/Los_Angeles": -8, "America/New_York": -5, "Europe/London": 0}


def clocks(local, zone):
    """鐘錶時間 → (UTC+8 的瞬間, 扣掉夏令時的當地時間)。"""
    aware = local.replace(tzinfo=ZoneInfo(zone), fold=0)
    beijing = aware.astimezone(timezone(timedelta(hours=8))).replace(tzinfo=None)
    if not aware.dst():
        return beijing, local
    return beijing, beijing + timedelta(hours=STANDARD[zone] - 8)


def ganzhi(n):
    return GAN[n % 10] + ZHI[n % 12]


def number(text):
    return next(n for n in range(60) if ganzhi(n) == text)


def day_number(day):
    return (day - date(2000, 1, 7)).days % 60  # 2000-01-07 是甲子日


def empty_branches(n):
    start = 10 + n // 10 * 10
    return ZHI[start % 12] + ZHI[(start + 1) % 12]


def year_month(beijing):
    table = terms(beijing.year)
    jie = table[:bisect_right(table, (beijing, 99))]
    month = next(index for _, index in reversed(jie) if index % 2 == 1)
    lichun = next(t for t, index in table if index == LICHUN and t.year == beijing.year)
    year = (beijing.year if beijing >= lichun else beijing.year - 1) - 4
    order = (month - LICHUN) // 2 % 12  # 寅月為 0
    return year % 60, GAN[(year % 5 * 2 + 2 + order) % 10] + ZHI[(order + 2) % 12], jie[-1][1]


def relation(master, stem):
    group = (GAN.index(stem) // 2 - GAN.index(master) // 2) % 5
    same = GAN.index(master) % 2 == GAN.index(stem) % 2
    return (("比肩", "劫财"), ("食神", "伤官"), ("偏财", "正财"), ("七杀", "正官"), ("偏印", "正印"))[group][not same]


def later(moment, months):
    """往後數幾個月。該月沒有這一天時取月底。"""
    year, month = divmod(moment.year * 12 + moment.month - 1 + months, 12)
    for day in range(moment.day, 0, -1):
        try:
            return moment.replace(year=year, month=month + 1, day=day)
        except ValueError:
            pass


def dayun_starts(local, beijing, forward):
    """可接受的「交運日 年份 虛歲」。三天折一年，即 6 小時折一個月，餘下每分鐘折 2 小時。

    兩套曆法的節氣可能差到 1 分鐘，折算後差 2 小時，所以前後 1 分鐘的結果都收。
    """
    jie = [t for t, index in terms(beijing.year) if index % 2 == 1]
    after = bisect_right(jie, beijing)
    gap = (jie[after] - beijing) if forward else (beijing - jie[after - 1])
    found = []
    for minutes in range(int(gap.total_seconds() // 60) - 1, int(gap.total_seconds() // 60) + 2):
        day = (later(local, max(minutes, 0) // 360) + timedelta(hours=max(minutes, 0) % 360 * 2)).date()
        text = f"{day} {day.year} {day.year - local.year + 1}"
        if text not in found:
            found.append(text)
    return found


def bazi(local, zone, gender):
    beijing, standard = clocks(local, zone)
    year, month, _ = year_month(beijing)
    day = day_number(standard.date())
    hour = (standard.hour + 1) // 2 % 12
    owner = day + (standard.hour == 23)  # 夜子時：日柱不換，時干用次日
    pillars = [ganzhi(year), month, ganzhi(day), GAN[(owner % 5 * 2 + hour) % 10] + ZHI[hour]]
    master = pillars[2][0]
    forward = (year % 2 == 0) == (gender == "男")
    turn = 1 if GAN.index(master) % 2 == 0 else -1
    return {
        "pillars": pillars,
        "shishen": [relation(master, p[0]) for i, p in enumerate(pillars) if i != 2],
        "hidden": [sorted(g + relation(master, g) for g in HIDDEN[p[1]]) for p in pillars],
        "nayin": [NAYIN[number(p) // 2] for p in pillars],
        "xunkong": [empty_branches(number(p)) for p in pillars],
        "dishi": [STAGES[(ZHI.index(p[1]) - ZHI.index(BIRTHPLACE[master])) * turn % 12] for p in pillars],
        "direction": "顺排" if forward else "逆排",
        "dayun": [ganzhi(number(month) + (step if forward else -step)) for step in range(1, 9)],
        "start": dayun_starts(local, beijing, forward),
    }


def qimen(local, zone):
    """轉盤、拆補、中五寄坤、23 時換日。"""
    beijing, standard = clocks(local, zone)
    year, month, term = year_month(beijing)
    yang = term < 12
    day = day_number((standard + timedelta(hours=1)).date())
    hour = (day * 12 + (standard.hour + 1) // 2 % 12) % 60
    ju = int(JU[term][day // 5 % 3])
    step = 1 if yang else -1
    earth = {(ju - 1 + step * i) % 9 + 1: stem for i, stem in enumerate("戊己庚辛壬癸丁丙乙")}
    where = {stem: palace for palace, stem in earth.items()}
    hidden = "戊己庚辛壬癸"[hour // 10]
    stem = GAN[hour % 10]

    def slot(palace):
        return RING.index(2 if palace == 5 else palace)

    head = where[hidden]
    target = slot(where[hidden if stem == "甲" else stem])
    turn = target - slot(head)                                            # 值符隨時干
    door_turn = slot((head - 1 + step * (hour % 10)) % 9 + 1) - slot(head)  # 值使隨時支逐宮移
    return {
        "jie": JIEQI[term],
        "ju": ("阳遁" if yang else "阴遁") + str(ju),
        "pillars": [ganzhi(year), month, ganzhi(day), ganzhi(hour)],
        "earth": "".join(earth[n] for n in range(1, 10)),
        "sky": "".join(earth[RING[(i - turn) % 8]] for i in range(8)),
        "star": [STARS[(i - turn) % 8] for i in range(8)],
        "door": [DOORS[(i - door_turn) % 8] for i in range(8)],
        "god": [GODS[step * (i - target) % 8] for i in range(8)],
        "xunkong": empty_branches(hour),
        "center": [earth[5], "天芮"],
    }
