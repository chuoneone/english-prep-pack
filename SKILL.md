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

1. **讀來源**：讀老師給的課本、單字表、對話或閱讀（Windows 的 .doc 可用 `scripts/tools/doc2txt.ps1 <檔> <輸出.txt>` 轉文字）。沒有課文就先問，不要憑記憶寫課文。
2. **列清單給老師確認**（一次列完，等老師說可以再做；老師說「直接做」就省略）：
   - 單字：分幾組、每組哪些字；要不要分程度（拼寫版 `write`、圈選版 `circle`，或兩種都出）
   - 字族與易混字：做哪幾張、各放哪些字
   - 文法：做哪幾個文法點
   - 漫畫：分成幾格、每格放哪句
   老師只要其中幾樣，就只做那幾樣。
3. **寫 JSON**：在輸出資料夾建 `_data/`（格式與規則見 content-rules.md，範例在 `scripts/examples/`）。
4. **插圖**：照 [references/images.md](references/images.md) 做。先問老師用哪種方式；一次生一張多格拼圖再裁切，開始前先報要生幾張。圖放 `_data/img/`，裁完逐張看。
5. **排版**：
   ```bash
   node scripts/build_vocab.mjs   _data/vocab.json   <輸出資料夾> [--level write|circle]
   node scripts/build_wordmap.mjs _data/maps.json    <輸出資料夾> [--answers] [--only ee]
   node scripts/build_grammar.mjs _data/grammar.json <輸出資料夾>
   node scripts/build_comic.mjs   _data/comic_dialogue.json <輸出資料夾>
   ```
   字族與易混字跑兩次：不加 `--answers` 是學生版，加了是教師版。
6. **檢查**：腳本印出的 `⚠` 一定要處理，改 JSON 重跑。再把成品轉成圖片逐頁看：Windows 用 `scripts/tools/docx2pdf.ps1` 叫 Word 轉 PDF（其他系統用 LibreOffice），PDF 再轉 PNG。核對圖文是否對應、答案對不對、單字有沒有斷行、例題和題目有沒有在同一頁。
7. **交付**：列出每個檔案的路徑與內容摘要（幾個字、幾題、幾頁）。`_data/` 留著，之後改題目只要改 JSON 重跑。同名檔案已存在時，先問要覆蓋還是另存。

## 注意

- 學習單上不寫學生名字，也不寫程度高低。
- 選項位置、題目順序由固定種子決定，同一份 JSON 每次排出來都一樣。
- 教材檔案只在本機產生，不會上傳。用生圖工具時，提示詞會送到該服務，所以提示詞只寫畫面描述，不放學生資料。
- 課文、翻譯是出版社的著作：做好的教材自己上課用，不要連同課文公開散布。
