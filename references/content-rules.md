# 出題規則與 JSON 格式

共通：
- 英文句子短（約 4～9 個字），只用學過的句型；每句附中文。圖片旁邊一定有中文。
- 每個大題第一格是例題，答案直接示範。例題用**前一個單元**的字，不洩漏這次的答案。
- 專有名詞、月份、星期、節日要大寫（November、Monday），`Excuse me.` 這類句子保留大寫和句點。
- 選項由腳本平均分配代號。單字選項長短本來就不同，不用硬湊長度。

## 1. 單字教材 vocab.json

```json
{ "title": "範例 Unit 1", "filePrefix": "U1", "levels": true,
  "example": { "text": "cake", "zh": "蛋糕", "distractors": ["dance", "teacher"], "sentence": "I want a piece of [cake].", "sentenceZh": "我想要一塊[蛋糕]。" },
  "groups": [ { "name": "城市裡的地方", "words": [
    { "text": "spend", "show": "spend / spent", "zh": "花費（金錢；時間）", "sentence": "I [spent] 300 dollars on this book.", "sentenceZh": "我[花了] 300 元買這本書。", "wrong": "during", "avoid": [] } ] } ] }
```
- `[ ]` 標目標字：英文句子裡會挖空，中文句子裡會加底線。過去式等變化形直接寫在 `[ ]` 裡。
- `show`：圖卡上要顯示的樣子（動詞三態、別名）。`wrong`：圈選版句子的錯誤選項，挑**放進句子明顯不對**的字。`avoid`：太像、會有兩個答案的字（clean／clean up）。
- 圖片預設 `img/<單字>.png`，空格改底線、去掉句點；也可以放同名 `.svg`。
- 一組 4～11 個字。

| 大題 | 拼寫版 write | 圈選版 circle |
|---|---|---|
| 一 圖卡 | 描一行、寫一行 | 6 個字母以內才描寫，長字改唸三次打勾 |
| 二 看圖選字 | 三選一寫代號 | 二選一圈起來 |
| 三 | 看圖從字庫找字，寫在四線格 | 三張圖一組配對代號 |
| 四 補字母 | 補 1～2 個字母 | 兩個字母圈一個 |
| 五 句子 | 從字庫找字填 | 二選一圈，旁邊有圖 |

## 2. 字族與易混字 maps.json

```json
{ "maps": [ { "id": "at", "fileName": "字族_at", "title": "英文字族：-at", "center": "-at", "sound": "rat 老鼠", "tip": "後面都是 [at]，只換第一個字母，就變成新的字。",
  "words": [ { "word": "r[at]", "zh": "老鼠", "note": "", "sentence": "There is a [rat] in the box.", "sentenceZh": "箱子裡有一隻老鼠。" } ] } ] }
```
- `word`、`tip`、`note` 裡的 `[ ]`＝標紅加底線；`sentence` 裡的 `[ ]`＝挖空。一張 2～6 個字。
- **字族**：從本課單字挑有常見字尾的字（rat → -at、king → -ing），再配 3～5 個簡單常用字。同一張的字，標紅的地方**唸法要一樣**；不一樣就要像 ea 那張寫明兩種唸法。
- **易混字**：長得像（horse／house／mouse）、只差尾巴（there／their／they）、用法容易混（some／any／many）。`note` 用一句話講差在哪裡。
- 提示要靠眼睛看得出來（字母、顏色、位置），不要只靠聽音分辨。

## 3. 文法學習單 grammar.json

一個文法點一份，不要把兩個新規則擠在同一份。順序固定：什麼時候用 → 規則表 → 記住 → 常見錯誤 → 圈一圈 → 填一填 → 排順序 → 寫句子。

- `*字*` 標紅。`patterns` 可放多個表格：`{ head: [...], rows: [[...]] }`。
- `pics: [["lion", 2]]` 會印兩隻獅子，學生可以數；單複數的題目一定要放對數量。
- 圈一圈：`"en": "There { is / are } a lion.", "a": "is"`；填一填：`"en": "There {is} a lion."`（大括號裡就是答案）。
- 排順序：`words` 全部小寫（專有名詞除外），片語不拆開（on the desk），3～4 塊；`a` 是完整句子，腳本會核對字有沒有少。
- 寫句子：給 `hints`，2 題就好。
- 每題只考這份教的規則。答案要唯一，中文要寫清楚（一隻、任何、一些）。

## 4. 課文漫畫 comic_*.json

```json
{ "title": "U1 Dialogue　A Picnic 野餐", "fileName": "U1 Dialogue", "perPage": 6, "panels": [ { "image": "img/d01.png", "lines": [ { "who": "Ben", "en": "Look! There is a big tree over there.", "zh": "你看！那邊有一棵大樹。" } ] } ] }
```
- 對話、閱讀各一份。英文和中文都照老師提供的課文與翻譯，全文照順序、不省略，逐句核對。
- 一格一句；很短的一問一答可以放同一格。對話每頁 6 格，閱讀句子長，每頁 4 格、`enSize` 18。
- 長句可以在逗號拆成兩格。
