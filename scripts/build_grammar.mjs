#!/usr/bin/env node
// 文法學習單：JSON → Word，一個文法點一份（規則 → 圈選 → 填空 → 排順序 → 完成句子 → 解答）
// 用法：node build_grammar.mjs <grammar.json> <輸出資料夾>
import fs from 'node:fs';
import path from 'node:path';
import { Document, Packer, AlignmentType } from 'docx';
import { readJson, safeName } from './lib/common.mjs';
import { t, p, boxed, cell, row, table, title, secTitle, gap, keep, makeImage, GRID, PAGE_W, THEME, RED } from './lib/en.mjs';

const [jsonPath, outDir] = process.argv.slice(2);
if (!jsonPath || !outDir) { console.error('用法：node build_grammar.mjs <grammar.json> <輸出資料夾>'); process.exit(1); }
const data = readJson(jsonPath);
const C = AlignmentType.CENTER;
const NUM = ['一', '二', '三', '四', '五', '六'];
for (const g of data.points) {
  const warnings = [], img = makeImage(jsonPath, warnings), body = [], key = [];
  // 句子裡用 *…* 標紅色重點
  const rich = (s, o = {}) => String(s).split(/(\*[^*]+\*)/).filter(Boolean).map((x) => (x[0] === '*' ? t(x.slice(1, -1), { bold: true, color: RED, ...o }) : t(x, o)));
  // pics: [["lion", 2]] → 兩隻獅子的小圖，讓學生數
  const pics = (q) => p((q.pics || []).flatMap(([n, c]) => Array.from({ length: c }, () => img(`img/${n}.png`, (q.pics || []).reduce((a, x) => a + x[1], 0) > 1 ? 42 : 58, n))), { alignment: C });
  body.push(...title(`${data.title}　${g.title}`));
  body.push(p([t('什麼時候用　', { bold: true, color: THEME }), t(g.when)], { spacing: { after: 100 } }));
  for (const pt of g.patterns) {
    const w = Math.floor(PAGE_W / pt.head.length), ws = pt.head.map(() => w);
    body.push(table([row(pt.head.map((h) => cell(p(t(h, { bold: true, size: 26 }), { alignment: C }), w, { shading: { fill: 'DBEAFE' } }))), ...pt.rows.map((r) => row(r.map((x) => cell(p(rich(x), { alignment: C }), w))))], ws), gap(100));
  }
  body.push(table([row([cell([p(t('記住', { bold: true, color: RED })), ...g.remember.map((x) => p(rich('・' + x), { spacing: { before: 40 } }))], PAGE_W)])], [PAGE_W], GRID(RED)), gap(80));
  g.mistakes.forEach((m) => body.push(p([t('✘ ', { color: RED, bold: true }), t(m.wrong, { strike: true }), t('　→　✔ ', { bold: true }), ...rich(m.right)], { spacing: { after: 60 } })));

  const add = (name, how, qs, exFn, qFn, ansFn) => {
    if (!qs || !qs.items.length) return;
    const h = `${NUM[key.length]}、${name}`;
    body.push(...secTitle(h, how));
    body.push(...keep(() => [table([row([cell(p(t('例', { bold: true, color: RED }), { alignment: C }), 700), cell(pics(qs.example), 1500), cell(exFn(qs.example), 8260)])], [700, 1500, 8260], GRID(RED)), gap(60, true)]));
    body.push(table(qs.items.map((q, i) => row([cell(pics(q), 1700), cell(qFn(q, i), 8760)])), [1700, 8760]));
    key.push([h, qs.items.map((q, i) => `${i + 1}. ${ansFn(q)}`)]);
  };
  const zh = (q) => p(t(q.zh, { size: 24 }), { indent: { left: 360 } });
  const split = (q) => { const m = q.en.match(/^([\s\S]*?)\{([^}]+)\}([\s\S]*)$/); if (!m) throw new Error('圈選／填空題要用 { } 標選項或空格：' + q.en); return m.slice(1); };
  const flat = (q, f) => q.en.split(/(\{[^}]+\})/).filter(Boolean).flatMap((x) => (x[0] === '{' ? f(x.slice(1, -1).split('/').map((s) => s.trim())) : [t(x)]));

  add('圈一圈', g.countFirst === false ? '看圖片和中文，再圈出正確的字。' : '先數圖片有幾個，再圈出正確的字。', g.circle,
    (q) => [p(flat(q, (o) => [t('( '), ...o.flatMap((x, i) => [...(i ? [t(' / ')] : []), x === q.a ? boxed(x) : t(x)]), t(' )')])), p(t(q.zh, { size: 24 }))],
    (q, i) => { const o = split(q)[1].split('/').map((s) => s.trim()); if (!o.includes(q.a)) warnings.push(`圈選題答案不在選項裡：${q.en}`); return [p([t(`${i + 1}. `), ...flat(q, (x) => [t(`( ${x.join(' / ')} )`)])], { spacing: { line: 320 } }), zh(q)]; },
    (q) => q.a);
  add('填一填', g.fill?.how || '看圖片和中文，把正確的字寫進空格。', g.fill,
    (q) => [p(flat(q, (o) => [t(`  ${o[0]}  `, { color: RED, bold: true, underline: {} })])), p(t(q.zh, { size: 24 }))],
    (q, i) => [p([t(`${i + 1}. `), ...flat(q, () => [t('____________')])], { spacing: { line: 380 } }), zh(q)],
    (q) => [...q.en.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]).join('、'));
  const chips = (q) => q.words.join('　/　');
  const same = (a, b) => { const n = (s) => s.toLowerCase().replace(/[.,?!]/g, '').split(/\s+/).filter(Boolean).sort().join(' '); return n(a) === n(b); };
  add('排順序', '把字排成正確的句子，寫在線上。第一個字要大寫，句尾記得標點。', g.order,
    (q) => [p(t(chips(q))), p(t(q.zh, { size: 24 })), p(t(q.a, { color: RED, bold: true }))],
    (q, i) => { if (!same(q.words.join(' '), q.a)) warnings.push(`排順序的字和答案對不起來：${q.a}`); return [p(t(`${i + 1}. ${chips(q)}`)), zh(q), p(t('　' + '_'.repeat(46)), { spacing: { before: 160, after: 40 } })]; },
    (q) => q.a);
  add('寫句子', '看圖片、中文和提示字，寫出完整的句子。', g.write,
    (q) => [p([t(q.zh), t(`　提示：${q.hints.join('、')}`, { size: 24 })]), p(t(q.a, { color: RED, bold: true }))],
    (q, i) => [p(t(`${i + 1}. ${q.zh}`)), p(t(`提示：${q.hints.join('、')}`, { size: 24 }), { indent: { left: 360 } }), p(t('　' + '_'.repeat(46)), { spacing: { before: 160, after: 40 } })],
    (q) => q.a);

  const ans = [p(t(`解答（教師用）　${data.title} ${g.title}`, { size: 30, bold: true, color: THEME }), { spacing: { after: 160 } }), ...key.flatMap(([h, a]) => [p(t(h, { bold: true, size: 26 }), { keepNext: true, spacing: { before: 140, after: 60 } }), ...a.map((x) => p(t(x, { size: 26 })))])];
  const page = { size: { width: 11906, height: 16838 }, margin: { top: 640, right: 720, bottom: 600, left: 720, header: 300, footer: 300 } };
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, safeName(g.fileName) + '.docx');
  fs.writeFileSync(file, await Packer.toBuffer(new Document({ sections: [{ properties: { page }, children: body }, { properties: { type: 'nextPage', page }, children: ans }] })));
  console.log('✓ ' + file);
  for (const w of new Set(warnings)) console.log('⚠ ' + w);
}
