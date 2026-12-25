---
name: english-prep-pack
description: 英文備課包：把一課英文（課本、單字表、對話或閱讀）一次做成四樣紙本教材——單字教材（Word：圖卡＋四線格抄寫、看圖選字、看圖寫字／配對、補字母、句子練習、解答，可出拼寫版與圈選版兩種程度）、字族與易混字心智圖（A4 橫式 PDF）、文法學習單（Word，一個文法點一份）、課文漫畫（A4 PNG＋PDF，英文附中文）。使用者說「英文備課包」「做 Unit X 的單字教材／字族／易混字／文法學習單／課文漫畫」「單字圈選版、拼寫版」時使用；只要其中一樣也用這個。
---

# 英文備課包

一課英文 → 四樣固定紙本教材：

| 教材 | 腳本 | 資料 | 輸出 |
|---|---|---|---|
| 單字教材 | `scripts/build_vocab.mjs` | `vocab.json` | `U1_單字第1組.docx`；分程度時加 `_圈選版`／`_拼寫版` |
| 字族與易混字 | `scripts/build_wordmap.mjs` | `maps.json`（一檔多張） | `字族_ee.pdf`、`易混字_chicken kitchen.pdf` |
| 文法學習單 | `scripts/build_grammar.mjs` | `grammar.json`（一檔多份） | `U1_文法1_There is與There are.docx` |
| 課文漫畫 | `scripts/build_comic.mjs` | `comic_*.json` | `U1 Dialogue-第1張.png`＋PDF |

分工：**AI 依 [references/content-rules.md](references/content-rules.md) 寫內容 JSON，腳本負責排版**。版面是固定的，要改內容就改 JSON 重跑，不要直接改 Word，也不要改腳本來「美化」。

## 第一次使用

```bash
cd <skill 資料夾>/scripts
npm install
```

需要：Node.js 18 以上、Chrome 或 Edge（找不到時設環境變數 `CHROME_PATH`）、字型 Comic Sans MS 與標楷體（Windows 有；沒有的電腦要自行安裝）、「芫荽 Iansui」（Google Fonts 免費下載，安裝到系統或放進 `assets/fonts/`）。

## 流程

**怎麼問**：能跳選項對話框就用對話框（例如 Claude Code 的 AskUserQuestion），不能就列編號讓老師回數字。
- 一次最多 4 題、每題最多 4 個選項，可以一起做的用複選，建議的放第一個。候選超過 4 個就分組成選項，完整清單寫在選項說明裡。
- 每個選項用一句話說明做出來是什麼，讓第一次用的老師也看得懂。
- 老師已經說過的不再問；老師說「直接做」「你決定」就照建議做，交付時說明選了什麼。
- 只說「做備課包」不等於全部都要，一定要先問要備哪些。沒勾的不做，也不問它的細節。

1. **問老師這次要備哪些**（複選，做任何東西之前先問）：
   - 單字教材（Word）：圖卡、四線格抄寫、看圖選字、補字母、句子練習
   - 字族與易混字（PDF）：相同字母的單字、容易看錯的單字，各畫成一張心智圖
   - 文法學習單（Word）：一個文法點一份，從規則表練到寫句子
   - 課文漫畫（PNG＋PDF）：照對話或閱讀的順序一格一句，英文附中文
   還沒給單字表或課文就同時請老師提供。
2. **讀來源**：讀老師給的課本、單字表、對話或閱讀（Windows 的 .doc 可用 `scripts/tools/doc2txt.ps1 <檔> <輸出.txt>` 轉文字）。沒有課文就先問，不要憑記憶寫課文。只讀出勾選項目需要的部分。
3. **依來源列出候選，請老師選內容**（只問有勾的）：
   - 單字：做哪幾組（選項寫出每組的字）；要拼寫版 `write`、圈選版 `circle`，或兩種都出
   - 字族與易混字：做哪幾張（選項寫出各放哪些字）
   - 文法：做哪幾個文法點
   - 漫畫：做對話、閱讀，或兩篇都做（說明裡寫大約幾格）
   - 插圖用哪種方式（有勾到要插圖的教材才問；先查電腦裝了哪些，見 images.md）

   題目超過 4 題，就接著再跳一次，不要省略。
4. **寫 JSON**：在輸出資料夾建 `_data/`（格式與規則見 content-rules.md，範例在 `scripts/examples/`）。
5. **插圖**：照 [references/images.md](references/images.md) 做。用老師在第 3 步選的方式；一次生一張多格拼圖再裁切，開始前先報要生幾張。圖放 `_data/img/`，裁完逐張看。
6. **排版**：
   ```bash
   node scripts/build_vocab.mjs   _data/vocab.json   <輸出資料夾> [--level write|circle]
   node scripts/build_wordmap.mjs _data/maps.json    <輸出資料夾> [--answers] [--only ee]
   node scripts/build_grammar.mjs _data/grammar.json <輸出資料夾>
   node scripts/build_comic.mjs   _data/comic_dialogue.json <輸出資料夾>
   ```
   字族與易混字跑兩次：不加 `--answers` 是學生版，加了是教師版。
7. **檢查**：腳本印出的 `⚠` 一定要處理，改 JSON 重跑。再把成品轉成圖片逐頁看：Windows 用 `scripts/tools/docx2pdf.ps1` 叫 Word 轉 PDF（其他系統用 LibreOffice），PDF 再轉 PNG。核對圖文是否對應、答案對不對、單字有沒有斷行、例題和題目有沒有在同一頁。
8. **交付**：列出每個檔案的路徑與內容摘要（幾個字、幾題、幾頁）。`_data/` 留著，之後改題目只要改 JSON 重跑。同名檔案已存在時，先問要覆蓋還是另存。

## 注意

- 學習單上不寫學生名字，也不寫程度高低。
- 選項位置、題目順序由固定種子決定，同一份 JSON 每次排出來都一樣。
- 教材檔案只在本機產生，不會上傳。用生圖工具時，提示詞會送到該服務，所以提示詞只寫畫面描述，不放學生資料。
- 課文、翻譯是出版社的著作：做好的教材自己上課用，不要連同課文公開散布。
