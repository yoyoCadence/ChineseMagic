"""把排盤核心的輸出縮成可與獨立來源逐項比對的欄位。隨機比對與 tests/engine-smoke.cjs 共用。"""
RING = (1, 8, 3, 4, 9, 2, 7, 6)  # 八宮順時針：坎艮震巽離坤兌乾


def bazi(output):
    pillars = [output["pillars"][key] for key in ("year", "month", "day", "time")]
    return {
        "pillars": [p["ganzhi"] for p in pillars],
        "shishen": [p["shishen_gan"] for i, p in enumerate(pillars) if i != 2],
        "hidden": [sorted(h["gan"] + h["shishen"] for h in p["hide_gan"]) for p in pillars],
        "nayin": [p["nayin"] for p in pillars],
        "xunkong": [p["xunkong"] for p in pillars],
        "dishi": [p["dishi"] for p in pillars],
        "direction": output["dayun"]["direction"],
        "dayun": [p["ganzhi"] for p in output["dayun"]["periods"][1:9]],
        "start": "{} {} {}".format(output["dayun"]["start"]["solar_date"], output["dayun"]["periods"][1]["start_year"],
                                   output["dayun"]["periods"][1]["start_age"]),
    }


def qimen(output):
    chart = output["chart"]
    palaces = {p["palace"]: p for p in chart["palaces"]}
    return {
        "jie": output["calendar"]["jieqi"]["active_jie"],
        "ju": chart["dun_type"] + str(chart["ju_number"]),
        "pillars": [output["ganzhi"][key] for key in ("year", "month", "day", "time")],
        "earth": "".join(palaces[n]["earth_stem"] for n in range(1, 10)),
        "sky": "".join(palaces[n]["sky_stem"] for n in RING),
        "star": [palaces[n]["star"] for n in RING],
        "door": [palaces[n]["door"] for n in RING],
        "god": [palaces[n]["god"] for n in RING],
        "xunkong": "".join(chart["kongwang"]),
        "center": [chart["center_hosting"]["center_stem"], palaces[chart["center_hosting"]["sky_palace"]]["star"]],
    }


def ziwei(output):
    chart = output["chart"]
    return {
        "ming": chart["ming_gong"]["branch"],
        "shen": chart["shen_gong"]["branch"],
        "ju": chart["wuxing_ju"]["name"],
        "lords": [chart["ming_zhu"], chart["shen_zhu"]],
        "palaces": {p["branch"]: [
            p["stem"] + p["name"],
            sorted(s["name"] + s["brightness"] + (s["sihua"] or "") for s in p["major_stars"]),
            sorted(s["name"] + (s["sihua"] or "") for s in p["minor_stars"]),
            sorted(p["adjective_stars"]),
            p["decadal"]["start_age"],
        ] for p in sorted(chart["palaces"], key=lambda p: "子丑寅卯辰巳午未申酉戌亥".index(p["branch"]))},
    }


PROJECTIONS = {"bazi": bazi, "qimen": qimen, "ziwei": ziwei}


def project(kind, output):
    return PROJECTIONS[kind](output)
