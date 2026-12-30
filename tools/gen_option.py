"""產生 data/option.js（入口網 index／option.html 共用的資料）。

用法：
    1. 在 Option 專案的 trading 目錄：python longrun.py --json cache/history/web.json
    2. python tools/gen_option.py D:/code/Option/trading/cache/history/web.json

SRF、0050 的權益取自 SRF 網頁（srf 那一頁的 const DATA），Option 對齊同一組日期（起點 2014-10-31 = 1）。
"""
import bisect
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRF_PAGE = os.path.join(ROOT, "index.html")


def main():
    with open(sys.argv[1], encoding="utf-8") as f:
        o = json.load(f)
    with open(SRF_PAGE, encoding="utf-8") as f:
        s = f.read()
    srf = json.JSONDecoder().raw_decode(s[s.index("const DATA = ") + 13:])[0]["eq"]
    s14 = o.pop("s14")
    v = [s14["v"][bisect.bisect_right(s14["d"], d) - 1] for d in srf["d"]]
    o["cmp"] = {"d": srf["d"], "opt": [round(x / v[0], 4) for x in v], "srf": srf["srf"], "s50": srf["s50"]}
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "option.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("const OPT = " + json.dumps(o, ensure_ascii=False, separators=(",", ":")) + ";\n")
    c = o["cmp"]
    print({k: c[k][-1] for k in ("opt", "srf", "s50")}, o["tw_stats"], o["yr"])


if __name__ == "__main__":
    main()
