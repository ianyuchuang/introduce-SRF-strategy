"""產生 data/option.js（入口網 index.html 與 option.html 共用的資料）。

用法：
    1. 在 Option 專案的 trading 目錄：
       python longrun.py --json cache/history/web.json
       python longrun_srf.py --json cache/history/srf.json      （SRF、Put 價差、SRF＋Put、0050 的權益）
    2. python tools/gen_option.py D:/code/Option/trading/cache/history
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    with open(os.path.join(sys.argv[1], "web.json"), encoding="utf-8") as f:
        o = json.load(f)
    with open(os.path.join(sys.argv[1], "srf.json"), encoding="utf-8") as f:
        o["cmp"] = json.load(f)
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "option.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("const OPT = " + json.dumps(o, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print({k: o["cmp"][k][-1] for k in ("srf", "mix", "opt", "s50")}, o["cmp"]["asof"], o["unit"], o["floor"])


if __name__ == "__main__":
    main()
