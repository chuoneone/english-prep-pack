# 插圖：先問老師用什麼方式，再省額度地生

## 1. 選內容時一起問（流程第 3 步）

列出四種方式讓老師選（可以混用，例如先用 A，額度用完換 C）：

| 方式 | 需要什麼 | 特色 |
|---|---|---|
| A. Antigravity CLI（`agy`） | Google 帳號 | 指令直接叫 Gemini 生圖，實測每張約 1 分鐘，可同時跑多張 |
| B. Codex CLI（`codex`） | ChatGPT 帳號（訂閱額度） | 內建 `$imagegen` 生圖技能；生圖比一般對話更快用完額度 |
| C. Google Flow CLI | Google 帳號、Chrome 或 Edge | 非官方工具，透過登入好的專用瀏覽器送 Google Flow；送出前會查價 |
| D. 不用生圖工具 | 不需要 | AI 直接用 emoji＋SVG 畫簡單示意圖，最快、零額度，但比較陽春 |

先查電腦裡有哪些已經裝好（有版本號就是裝好了）：

```bash
agy --version
codex --version
# Google Flow CLI（Windows）：%USERPROFILE%\.google-flow-cli\cli\google-flow-cli.cmd --version
# Google Flow CLI（Mac/Linux）：~/.google-flow-cli/cli/google-flow-cli --version
```

## 2. 沒裝的話帶老師安裝

安裝前先跟老師說要裝什麼、從哪裡下載，老師同意才執行。**登入一律由老師本人在瀏覽器完成**，不要代填帳號密碼或驗證碼。指令以官方頁面為準，若官方改版就照官方的做。

**A. Antigravity CLI**（官方說明：https://antigravity.google/docs/cli/install ）
- Windows PowerShell：`irm https://antigravity.google/cli/install.ps1 | iex`
- macOS／Linux：`curl -fsSL https://antigravity.google/cli/install.sh | bash`
- 登入：`agy login`（開瀏覽器選 Continue with Google）；確認：`agy login --status`
- 生圖指令（在一個空資料夾裡執行，圖片會存在那裡）：
  `agy -p "請生成一張圖片並存成 <檔名>.png（<比例>）：<提示詞>" --output-format json --print-timeout 4m`
  可加 `--model <模型>`（`agy models` 列出可用模型，選便宜快速的）。生圖不能用 `--mode plan`（plan 模式只寫計畫）；**不要**加 `--dangerously-skip-permissions`。回傳 JSON 的 `response` 是空的或有 `denied_actions` 就是失敗。資料夾裡沒有圖時，先到 `~/.gemini/antigravity-cli/brain/<對話編號>/` 找（常是 `.jpg`），有就直接拿來用，不要重生浪費額度。

**B. Codex CLI**（官方說明：https://developers.openai.com/codex/cli ）
- 安裝：`npm install -g @openai/codex`（官方頁另有 macOS／Linux 安裝腳本與 Homebrew）
- 登入：執行 `codex`，選 Sign in with ChatGPT
- 生圖：在 Codex 裡描述要的圖並加上 `$imagegen`，請它存到指定路徑；不互動時用 `codex exec --sandbox workspace-write '$imagegen <提示詞，並說明存檔路徑>'`（預設沙盒是唯讀，不加會存不了檔；要用單引號，免得 `$imagegen` 被當成變數；參數以 `codex exec --help` 為準）。

**C. Google Flow CLI**（說明頁：https://toolsai.github.io/Google-Flow-CLI/ ，原始碼 https://github.com/Toolsai/Google-Flow-CLI ）
- 照倉庫的 `docs/INSTALL.md` 下載完整 ZIP 並解壓，執行 `Install-Windows.bat`／`Install-Mac.command`／`Install-Linux.sh`。
- 安裝後會一起裝好它自己的 skill（`google-flow-cli`），生圖、登入、查價都照那份 skill 做；送出前先查價，非 0 點要老師同意。

**D. emoji＋SVG**：不用安裝，見第 4 節。

## 3. 省額度：一次生一整格，再裁切

**不要一張一張生。** 先寫 `images.json`，`scripts/gen_grids.mjs` 會自動組好提示詞、合成多格拼圖、裁成單張。範例見 `scripts/examples/images.json`。

```json
{ "outDir": "img", "groups": [
  { "prefix": "v", "style": "可愛的 3D 動畫電影風格…", "cols": 3, "rows": 2, "square": true, "cells": [ { "name": "apple", "desc": "一顆紅蘋果" } ] },
  { "prefix": "d", "style": "兒童漫畫插圖…固定人物：…", "ratio": "4:3", "cols": 2, "rows": 2, "square": false, "cells": [ { "name": "d01", "desc": "…" } ] } ] }
```

- 單字、字族、文法共用同一批圖：`name`＝單字，空格改底線、去掉句點。一張拼圖 6 格（3 欄 × 2 列）。
- 漫畫一張拼圖 4 格（2 欄 × 2 列），`style` 裡每次都重複寫人物長相和場景，前後才會一致。
- 抽象字畫**例句的情境**（help → 幫老奶奶提東西）。
- **方向、位置要準的字**（north、turn left、across from、corner）不要生圖，用 SVG 畫示意圖。

**用 agy**：

```bash
node scripts/gen_grids.mjs _data/images.json <暫存資料夾> --jobs 3 [--model <模型>]
```

一張約 1～2 分鐘。已經有的圖會跳過，失敗就重跑同一個指令。出現 429／RESOURCE_EXHAUSTED 是額度用完，停下來等重置或換別的方式，不要一直重試。

**用 Codex、Google Flow 或其他工具**：

1. `node scripts/gen_grids.mjs _data/images.json <暫存資料夾> --dump prompts.json` 匯出提示詞（陣列）。
2. 用選好的工具照順序各生一張大圖。
3. 把大圖路徑照同樣順序寫進 `images.txt`（一行一張），再跑 `node scripts/gen_grids.mjs _data/images.json <暫存資料夾> --crop images.txt` 裁切。

裁完每張都要看：有沒有字、順序對不對、有沒有被切到、和中文對不對得上。不好的就刪掉那張 png 再跑一次，只會補那一格。

## 4. 不生圖：AI 用 emoji＋SVG 畫

- 每個字一個 `img/<單字>.svg`，單字、字族、文法找不到同名 png 時會自動改用 svg，JSON 不用改。
- 畫法：正方形 `viewBox="0 0 400 400"` 並寫清楚 `width`、`height`，白底，用 1～4 個 emoji（`<text>`，`font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji"`）加簡單形狀組成畫面。`scripts/examples/img/` 就是這樣畫的。
- 不放文字，主體大、置中，學生一眼看得懂和詞義的關係。
- 漫畫也可以（JSON 的 `image` 直接寫 `.svg`），但格數多時不容易連貫，建議用生圖工具或由老師提供圖片。
