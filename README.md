# 台股程式交易策略介紹

- 入口網：https://ianyuchuang.github.io/introduce-SRF-strategy/
- SRF 無限轉倉網格：https://ianyuchuang.github.io/introduce-SRF-strategy/srf.html
- 選擇權 Put 價差：https://ianyuchuang.github.io/introduce-SRF-strategy/option.html

## SRF 無限轉倉網格

網頁：`srf.html`（原檔：`SRF 無限轉倉網格.html`）

第 7 幕「漲跌回放」的資料 `const RP` 由 `python tools\gen_rp.py` 產生（讀 `D:\trade_SRF\data\0050_daily.csv`，規則同 `compare_etf.py --up-grid loss --up-trigger 0.02`，另加「上線時已在市價之上的買線不回補」），輸出整行直接取代 `srf.html` 裡的 `const RP = ...;`；`--legacy` 可逐位元重現舊版資料以核對邏輯。

## 入口網與選擇權 Put 價差

- `index.html`：入口網，連到兩個策略並比較 2014-10-31 起的權益。
- `option.html`：選擇權 Put 價差策略介紹與 2012-11-21（週選上市）起的回測。
- `assets/`：這兩頁共用的樣式與圖表；`data/option.js`：回測資料，由 `python tools\gen_option.py <Option 專案的 trading\cache\history>` 產生
  （讀 `longrun.py --json` 的 web.json 與 `longrun_srf.py --json` 的 srf.json；兩支都在 Option 專案的 `trading\`）。
