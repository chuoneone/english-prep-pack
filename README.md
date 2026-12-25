# 英文備課包 english-prep-pack

給國中小英文老師（特教、一般班都可以）的 AI Agent Skill：把一課英文一次做成四樣紙本教材。

| 教材 | 長什麼樣子 |
|---|---|
| 單字教材（Word） | 圖卡＋四線格抄寫 → 看圖選字 → 看圖寫字或配對 → 補字母 → 句子練習 → 解答 |
| 字族與易混字（PDF） | A4 橫式心智圖，相同或容易看錯的字母標紅，每字有挖空例句與插圖，分學生版、教師版 |
| 文法學習單（Word） | 一個文法點一份：規則表 → 常見錯誤 → 圈一圈 → 填一填 → 排順序 → 寫句子 → 解答 |
| 課文漫畫（PNG＋PDF） | A4 直式，照課文順序一格一句，英文大字附中文 |

單字教材可以出兩種程度：**拼寫版**（抄寫、三選一、自己寫單字）和**圈選版**（抄寫少、二選一、三張圖一組配對），同一份資料直接產生，程度差很多的學生也能一起上課。

適用 Claude Code、Codex、Gemini CLI 等能讀 `SKILL.md` 並執行指令的 Agent。內容由 AI 依 `references/content-rules.md` 出題，排版交給 `scripts/` 的 Node 腳本，所以每次做出來的版面都一樣。

## 安裝

1. 把整個資料夾放進 Agent 的 skills 資料夾（Claude Code：`~/.claude/skills/english-prep-pack`）。
2. 安裝排版套件：
   ```bash
   cd english-prep-pack/scripts
   npm install
   ```
3. 安裝字型 [芫荽 Iansui](https://fonts.google.com/specimen/Iansui)（免費），也可以把 ttf 放進 `assets/fonts/`。另外會用到 Comic Sans MS 和標楷體，Windows 有內建。
4. 電腦要有 Chrome 或 Edge（轉 PDF 用）。

目前只在 Windows 上測試過。

## 使用

對 Agent 說：

> 用英文備課包做 Unit 3，單字表和對話在附件，單字要拼寫版和圈選版

Agent 會分兩次讓你選，選完才產生檔案：

1. **這次要備哪些**：單字教材、字族與易混字、文法學習單、課文漫畫，可以複選，沒勾的不做。
2. **內容要放什麼**：讀完課文後列出建議的單字分組、字族、文法點和漫畫內容，只問你有勾的。

不想一題一題選，就說「你決定」。只要其中一樣也可以：「幫我把這 8 個單字做成單字教材」。

## 插圖怎麼來

Agent 會先問你要用哪一種，沒裝的話會帶你安裝：

| 方式 | 需要 |
|---|---|
| Antigravity CLI（agy） | Google 帳號 |
| Codex CLI | ChatGPT 帳號 |
| Google Flow CLI（非官方工具） | Google 帳號、Chrome 或 Edge |
| 都不用：AI 用 emoji＋SVG 畫 | 不用安裝、不花額度，圖比較簡單 |

為了省額度，單字圖一次生 6 格拼圖再自動裁開，12 個字只要生 2 張。詳細做法見 [references/images.md](references/images.md)。

## 自己跑腳本

`scripts/examples/` 有一份自編的野餐範例（圖是 emoji＋SVG），安裝好就能直接試：

```bash
node scripts/build_vocab.mjs scripts/examples/vocab.json out --level write
node scripts/build_vocab.mjs scripts/examples/vocab.json out --level circle
node scripts/build_wordmap.mjs scripts/examples/maps.json out --answers
node scripts/build_grammar.mjs scripts/examples/grammar.json out
node scripts/build_comic.mjs scripts/examples/comic_dialogue.json out
```

## 做出來的教材怎麼用

備課包本身的授權看 [LICENSE](LICENSE)；用它做出來的教材，照下面的說明：

**平常使用**

- 可以上課用、印給學生、自己修改，不用問，也不用標出處（歡迎註明「米克師」）。
- 可以分享給同事或放在班網；補習班、家教上課也可以用。
- 不可以把做出來的教材拿去賣。
- 用到課文、翻譯的，請留在自己的課堂使用，不要公開；那是出版社的著作，課文漫畫尤其要注意。
- 有學生姓名或弱點紀錄的，不要公開。
- 內容由 AI 產生，單字、句子和答案，使用前請老師自己看過。

**拿去比賽**

可以參加教案、教材比賽，比賽獎金不算商用，但請做到：

- 在作品說明註明：「教材使用米克師的『英文備課包』（AI 工具）製作」，並寫出自己設計和修改的部分。
- 不可以把備課包本身、版型或程式當成自己的原創作品參賽。
- 自己確認比賽能不能用 AI、要不要揭露。
- 比賽要求著作權歸主辦單位時，只能交出自己寫的內容，不包含版型和程式；有這種情況請先聯絡米克師。
- 用到課本內容的，要另外取得出版社同意。

## 授權

見 [LICENSE](LICENSE)。範例內容為自編，不含任何課本課文；課文與翻譯是出版社的著作，用課本做出來的教材請留在自己的課堂使用。
