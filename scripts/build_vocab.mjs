#!/usr/bin/env node
// 單字教材：JSON → Word（一組一份）
// 用法：node build_vocab.mjs <資料.json> <輸出資料夾> [--level write|circle]
//   write（預設，拼寫版）：抄寫兩行、三選一、看圖寫單字、補兩個字母、字庫填句子
//   circle（圈選版）：短字才抄寫、二選一、三張圖一組配對、二選一補字母、二選一圈句子
import fs from 'node:fs';
import path from 'node:path';
import { Document, Packer, AlignmentType } from 'docx';
import { readJson, safeName, seededShuffle, seedOf, balancedSlots } from './lib/common.mjs';
import { t, hand, p, boxed, cell, row, table, title, secTitle, bankBox, gap, keep, makeImage, fourLine, blankLetters, splitTarget, zhRuns, NB, GRID, PAGE_W, THEME, RED } from './lib/en.mjs';

const argv = process.argv.slice(2);
const li = argv.indexOf('--level');
const level = li >= 0 ? argv[li + 1] : 'write';
const [jsonPath, outDir] = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--level');
if (!jsonPath || !outDir || !['write', 'circle'].includes(level)) { console.error('用法：node build_vocab.mjs <資料.json> <輸出資料夾> [--level write|circle]'); process.exit(1); }
const data = readJson(jsonPath);
const easy = level === 'circle';
const LAB = ['A', 'B', 'C', 'D', 'E', 'F'];
const C = AlignmentType.CENTER;

data.groups.forEach((g, gi) => {
  if (g.words.length < 4) throw new Error(`第 ${gi + 1} 組少於 4 個字`);
});

for (const [gi, g] of data.groups.entries()) {
  const warnings = [];
  const img = makeImage(jsonPath, warnings);
  const W = g.words.map((w, id) => ({ ...w, id, show: w.show || w.text, image: w.image || `img/${w.text.replace(/ /g, '_').replace(/\./g, '')}.png` }));
  const seed = seedOf(data.title + gi + W.map((w) => w.text).join());
  const ex = data.example;
  const exImg = ex.image || `img/${ex.text.replace(/ /g, '_')}.png`;
  // 干擾選項：先用出現次數最少的字，避免同一個字一直當錯的選項
  const used = {};
  const others = (w, k, s) => {
    const a = seededShuffle(W.filter((o) => o.id !== w.id && !(w.avoid || []).includes(o.text)), s).sort((x, y) => (used[x.id] || 0) - (used[y.id] || 0)).slice(0, k);
    a.forEach((o) => (used[o.id] = (used[o.id] || 0) + 1));
    return a.map((o) => o.text);
  };
  const place = (w, k, slot, s) => { const a = others(w, k - 1, s); a.splice(slot, 0, w.text); return a; };
  const key = [];
  const body = [];

  // 1 圖卡＋抄寫
  body.push(...title(`${data.title}　單字第 ${g.no || gi + 1} 組${g.name ? `：${g.name}` : ''}`));
  body.push(...secTitle('一、單字圖卡', easy ? '唸一次，打一個勾。有四線格的字，照灰色的字描一次，再寫一次。' : '先唸一次。第一行照灰色的字描，第二行自己寫。'));
  const cw = [2100, 2960, 5400];
  body.push(table(W.map((w) => {
    const short = !easy || w.text.replace(/[^a-z]/gi, '').length <= 6;
    const write = short
      ? [p(fourLine(w.text, 340, 50), { alignment: C }), p(fourLine('', 340, 50), { alignment: C })]
      : [p(t('唸三次：□　□　□', { size: 28 }), { alignment: C })];
    return row([
      cell(p(img(w.image, easy ? 104 : 108, w.text), { alignment: C }), cw[0]),
      cell([p(hand(w.show, { size: w.show.length > 13 ? 30 : 38, bold: true }), { alignment: C }), p(t(w.zh, { size: 28 }), { alignment: C })], cw[1]),
      cell(write, cw[2]),
    ]);
  }), cw));

  // 圖＋題目的雙欄版面
  const Q = [1900, 3330, 1900, 3330];
  const twoCol = (items, render) => {
    const rows = [];
    for (let i = 0; i < items.length; i += 2) rows.push(row([...render(items[i], i), ...(items[i + 1] ? render(items[i + 1], i + 1) : [cell(p([]), Q[2]), cell(p([]), Q[3])])]));
    return table(rows, Q);
  };
  const exRow = (left, right) => table([row([cell(p(t('例', { bold: true, color: RED }), { alignment: C }), 700), cell(left, 1900), cell(right, 7860)])], [700, 1900, 7860], GRID(RED));

  // 2 看圖選單字
  const k = easy ? 2 : 3;
  const o2 = seededShuffle(W, seed + 1), s2 = balancedSlots(o2.length, k, seed + 2);
  const ans2 = [];
  const exDis = ex.distractors;
  if (easy) {
    body.push(...secTitle('二、看圖圈單字', '看圖片和中文，圈出正確的英文。'));
    body.push(...keep(() => [exRow(p(img(exImg, 76, ex.text), { alignment: C }), p([t(`${ex.zh}　　`), boxed(ex.text, { en: 'Comic Sans MS', size: 32 }), hand(`　　${exDis[0]}`, { size: 32 })])), gap(80, true)]));
  } else {
    body.push(...secTitle('二、看圖選單字', '看圖片和中文，把正確的代號寫在括號裡。'));
    body.push(...keep(() => [exRow(p(img(exImg, 76, ex.text), { alignment: C }), p([t('( '), t('B', { bold: true, color: RED }), t(` ) ${ex.zh}　　(A) ${exDis[0]}　(B) ${ex.text}　(C) ${exDis[1]}`)])), gap(80, true)]));
  }
  body.push(twoCol(o2, (w, i) => {
    const opt = place(w, k, s2[i], seed + 50 + i);
    ans2.push(`${i + 1}. ${easy ? w.text : LAB[s2[i]]}`);
    return [cell(p(img(w.image, 80, w.text), { alignment: C }), Q[0]), cell([
      p(t(easy ? `${i + 1}. ${w.zh}` : `${i + 1}. (　　) ${w.zh}`)),
      ...opt.map((x, j) => p(easy ? hand(x, { size: 32 }) : t(`(${LAB[j]}) ${x}`), { indent: { left: 360 }, spacing: easy ? { before: 60 } : {} })),
    ], Q[1])];
  }));
  key.push([easy ? '二、看圖圈單字' : '二、看圖選單字', ans2]);

  // 3 看圖寫單字／三張一組配對
  const o3 = seededShuffle(W, seed + 3), ans3 = [];
  if (easy) {
    body.push(...secTitle('三、圖片配對', '三張圖一組。看圖片和中文，把單字的代號寫在括號裡。'));
    const chunks = [];
    for (let i = 0; i < o3.length; i += 3) chunks.push(o3.slice(i, i + 3));
    if (chunks.length > 1 && chunks.at(-1).length === 1) chunks.at(-2).push(...chunks.pop());
    chunks.forEach((c, ci) => {
      let bank = seededShuffle(c, seed + 70 + ci);
      if (bank.every((w, i) => w === c[i])) bank = [...bank.slice(1), bank[0]];
      const w = Math.floor(PAGE_W / c.length), ws = c.map(() => w);
      body.push(table([
        row([cell(p(hand(bank.map((x, i) => `${LAB[i]}. ${x.text}`).join('　　　'), { bold: true, size: 30 }), { alignment: C, keepNext: true }), PAGE_W, { columnSpan: c.length })]),
        row(c.map((x) => cell([p(img(x.image, 118, x.text), { alignment: C }), p(t(`(　　) ${x.zh}`), { alignment: C })], w))),
      ], ws), gap(100));
      ans3.push(`第 ${ci + 1} 組 ${c.map((x) => LAB[bank.indexOf(x)]).join('、')}`);
    });
  } else {
    body.push(...secTitle('三、看圖寫單字', '從字庫找出單字，寫在四線格裡。'));
    for (let i = 0; i < o3.length; i += 6) {
      const part = o3.length - i <= 7 ? o3.slice(i) : o3.slice(i, i + 6);
      body.push(bankBox(seededShuffle(part, seed + 80 + i).map((w) => w.text)), gap(60, true));
      body.push(twoCol(part, (w, j) => { ans3.push(`${i + j + 1}. ${w.text}`); return [cell(p(img(w.image, 70, w.text), { alignment: C }), Q[0]), cell([p(t(`${i + j + 1}. ${w.zh}`), { spacing: { after: 30 } }), p(fourLine('', 205, 46))], Q[1])]; }), gap(80));
      if (part.length > 6) break;
    }
  }
  key.push([easy ? '三、圖片配對（由左到右）' : '三、看圖寫單字', ans3]);

  // 4 補字母
  const o4 = seededShuffle(W, seed + 4), ans4 = [];
  const s4 = balancedSlots(o4.length, 2, seed + 5);
  const SW = { a: 'o', e: 'a', i: 'e', o: 'a', u: 'i' };
  body.push(...secTitle('四、補字母', easy ? '看中文，圈出正確的字母。' : '看中文，把缺少的字母寫進空格。'));
  const H = [1960, 3270, 1960, 3270];
  const bl = (w) => blankLetters(w.text, easy ? 1 : w.text.length <= 4 ? 1 : 2);
  const exb = blankLetters(ex.text, 1), exWrong = SW[exb.letters[0]] || 'e';
  body.push(...keep(() => [table([row([cell(p(t('例', { bold: true, color: RED }), { alignment: C }), 700), cell(p(t(ex.zh), {}), 1900), cell(p(easy
    ? [hand(exb.shown, { size: 32 }), t('　　'), boxed(exb.letters[0], { en: 'Comic Sans MS', size: 32 }), hand(`　${exWrong}`, { size: 32 })]
    : [...ex.text].flatMap((ch, i) => [exb.index.includes(i) ? hand(` ${ch} `, { size: 32, color: RED, underline: {} }) : hand(` ${ch} `, { size: 32 })])), 7860)])], [700, 1900, 7860], GRID(RED)), gap(80, true)]));
  const rows4 = [];
  const c4 = (w, i) => {
    const b = bl(w);
    ans4.push(`${i + 1}. ${b.letters.join('、')}（${w.text}）`);
    const wrong = SW[b.letters[0].toLowerCase()] || (b.letters[0] === 'n' ? 'm' : 'n');
    const two = s4[i] ? `${wrong}　${b.letters[0]}` : `${b.letters[0]}　${wrong}`;
    return [cell(p(t(`${i + 1}. ${w.zh}`, { size: 26 })), H[0]), cell(easy ? [p(hand(b.shown, { size: 28 })), p(hand(`( ${two} )`, { size: 32, bold: true }))] : p(hand(b.shown, { size: 28 }), { spacing: { before: 100, after: 100 } }), H[1])];
  };
  const mk4 = (i) => row([...c4(o4[i], i), ...(o4[i + 1] ? c4(o4[i + 1], i + 1) : [cell(p([]), H[2]), cell(p([]), H[3])])]);
  // 整張表留在同一頁：除了最後一列，每列都「與下段同頁」
  for (let i = 0; i < o4.length; i += 2) rows4.push(i + 2 < o4.length ? keep(() => mk4(i)) : mk4(i));
  body.push(table(rows4, H));
  key.push(['四、補字母', ans4]);

  // 5 句子
  const o5 = seededShuffle(W, seed + 6), s5 = balancedSlots(o5.length, 2, seed + 7), ans5 = [];
  const exS = splitTarget(ex.sentence, ex.text, warnings);
  body.push(...secTitle('五、句子練習', easy ? '看中文畫線的地方，圈出正確的英文。' : '看中文畫線的地方，從字庫找出單字寫進句子。'));
  body.push(...keep(() => [table([row([cell(p(t('例', { bold: true, color: RED }), { alignment: C }), 700), cell([
    p(easy ? [t(`${exS.before}( `), boxed(exS.answer), t(` / ${exDis[0]} )${exS.after}`)] : [t(exS.before), t(`  ${exS.answer}  `, { color: RED, bold: true, underline: {} }), t(exS.after)]),
    p(zhRuns(ex.sentenceZh)),
  ], 9760)])], [700, 9760], GRID(RED)), gap(80, true)]));
  const sent = (w, i) => {
    const s = splitTarget(w.sentence, w.text, warnings);
    if (!/\[/.test(w.sentenceZh || '')) warnings.push(`「${w.text}」的中文句沒有用 [ ] 標出目標詞`);
    ans5.push(`${i + 1}. ${s.answer}`);
    const cap = (x) => (s.before.trim() ? x : x[0].toUpperCase() + x.slice(1));
    const wrong = w.wrong || others(w, 1, seed + 300 + i)[0];
    const pair = s5[i] ? [wrong, s.answer] : [s.answer, wrong];
    const en = easy ? `${s.before}( ${pair.map(cap).join(' / ')} )${s.after}` : `${s.before}${'_'.repeat(Math.max(10, s.answer.length + 5))}${s.after}`;
    return [p(t(`${i + 1}. ${en}`), { spacing: { line: easy ? 300 : 340 }, keepNext: i === 0 }), p(zhRuns(w.sentenceZh), { indent: { left: 360 } })];
  };
  if (easy) body.push(table(o5.map((w, i) => row([cell(p(img(w.image, 62, w.text), { alignment: C }), 1300), cell(sent(w, i), 9160)])), [1300, 9160]));
  else for (let i = 0; i < o5.length; i += 6) {
    const part = o5.length - i <= 7 ? o5.slice(i) : o5.slice(i, i + 6);
    body.push(bankBox(seededShuffle(part, seed + 90 + i).map((w) => splitTarget(w.sentence, w.text, warnings).answer)), gap(60, true));
    body.push(table(part.map((w, j) => row([cell(sent(w, i + j), PAGE_W)])), [PAGE_W], NB), gap(80));
    if (part.length > 6) break;
  }
  key.push(['五、句子練習', ans5]);

  // 解答頁
  const ansPage = [p(t(`解答（教師用）　${data.title} 單字第 ${g.no || gi + 1} 組　${easy ? '圈選版' : '拼寫版'}`, { size: 30, bold: true, color: THEME }), { spacing: { after: 200 } }), ...key.flatMap(([h, a]) => [p(t(h, { bold: true, size: 26 }), { keepNext: true, spacing: { before: 160, after: 60 } }), p(t(a.join('　　'), { size: 26 }))])];

  const page = { size: { width: 11906, height: 16838 }, margin: { top: 640, right: 720, bottom: 600, left: 720, header: 300, footer: 300 } };
  const doc = new Document({ sections: [{ properties: { page }, children: body }, { properties: { type: 'nextPage', page }, children: ansPage }] });
  fs.mkdirSync(outDir, { recursive: true });
  const suffix = data.levels ? (easy ? '_圈選版' : '_拼寫版') : '';
  const file = path.join(outDir, safeName(`${data.filePrefix}_單字第${g.no || gi + 1}組${suffix}`) + '.docx');
  fs.writeFileSync(file, await Packer.toBuffer(doc));
  console.log(`✓ ${file}（${W.length} 個字）`);
  for (const w of new Set(warnings)) console.log('⚠ ' + w);
}
