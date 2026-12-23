// 英文備課包共用：Word 小零件、四線格圖、挖字母
import fs from 'node:fs';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { Paragraph, Table, TableRow, TableCell, WidthType, TextRun, ImageRun, VerticalAlign, AlignmentType, BorderStyle, TableLayoutType } from 'docx';
import { requireFont, imageSize, ensureRaster, resolveFrom } from './common.mjs';

export const THEME = '1D4ED8', RED = 'DC2626';
export const PAGE_W = 10460; // A4 扣掉左右 0.5 吋邊界（twips）
const fontOf = (en) => ({ ascii: en, hAnsi: en, cs: en, eastAsia: '標楷體' });
export const t = (text, o = {}) => { const { en = 'Arial', ...r } = o; return new TextRun({ text, size: 28, font: fontOf(en), ...r }); };
export const hand = (text, o = {}) => t(text, { en: 'Comic Sans MS', ...o });
let KEEP = false; // keep(() => …)：裡面的段落都「與下段同頁」，例題才不會和題目分在兩頁
export const keep = (fn) => { KEEP = true; try { return fn(); } finally { KEEP = false; } };
export const p = (children, o = {}) => new Paragraph({ children: Array.isArray(children) ? children : [children], ...(KEEP ? { keepNext: true } : {}), ...o });
export const boxed = (text, o = {}) => t(` ${text} `, { bold: true, color: RED, border: { style: BorderStyle.SINGLE, size: 12, color: RED, space: 1 }, ...o });

const none = { style: BorderStyle.NONE, size: 0, color: 'auto' };
export const NB = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
const line = (color, size = 4) => ({ style: BorderStyle.SINGLE, size, color });
export const GRID = (c = '94A3B8') => ({ top: line(c, 8), bottom: line(c, 8), left: line(c, 8), right: line(c, 8), insideHorizontal: line(c), insideVertical: line(c) });

export const cell = (children, width, o = {}) => new TableCell({ children: Array.isArray(children) ? children : [children], width: { size: width, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 100, right: 100 }, ...o });
export const row = (cells, o = {}) => new TableRow({ cantSplit: true, children: cells, ...o });
export const table = (rows, widths, borders = GRID()) => new Table({ rows, columnWidths: widths, width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, layout: TableLayoutType.FIXED, borders });

export const title = (text) => [
  p(t(text, { size: 34, bold: true, color: THEME }), { alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  p(t('班級：＿＿＿＿＿＿　姓名：＿＿＿＿＿＿＿＿', { size: 24 }), { alignment: AlignmentType.RIGHT, spacing: { after: 120 } }),
];
export const secTitle = (text, how) => [
  p(t(text, { size: 30, bold: true, color: THEME }), { keepNext: true, spacing: { before: 240, after: 40 } }),
  ...(how ? [p(t(how, { size: 24 }), { keepNext: true, spacing: { after: 120 } })] : []),
];
export const bankBox = (words) => new Table({ width: { size: PAGE_W, type: WidthType.DXA }, columnWidths: [PAGE_W], borders: GRID(THEME), rows: [row([cell(p([t('字庫　', { size: 24, bold: true, color: THEME }), hand(words.join('　　'), { bold: true })], { alignment: AlignmentType.CENTER, spacing: { before: 40, after: 40 }, keepNext: true }), PAGE_W)])] });
export const gap = (after = 120, keepNext = false) => p([], { spacing: { after, line: 120 }, keepNext });

// 圖片（等比例縮到 box 內）
export function makeImage(jsonPath, warnings) {
  return (file, box, label = '') => {
    const want = resolveFrom(jsonPath, file), svg = want?.replace(/\.png$/i, '.svg');
    const f = ensureRaster(want && !fs.existsSync(want) && fs.existsSync(svg) ? svg : want); // 沒有 png 就找同名 svg
    if (!f || !fs.existsSync(f)) { if (file) warnings.push(`找不到「${label}」的圖片：${file}`); return t('　', { size: 20 }); }
    const data = fs.readFileSync(f), s = imageSize(data), k = Math.min(box / s.w, box / s.h);
    return new ImageRun({ type: s.type, data, transformation: { width: Math.round(s.w * k), height: Math.round(s.h * k) } });
  };
}

// 四線格：word 有給就印淡灰字讓學生描；沒給就是空白格
let handReady = false;
export function fourLine(word, w = 330, h = 52) {
  if (!handReady) { GlobalFonts.registerFromPath(requireFont('comic.ttf'), 'Hand'); handReady = true; }
  const S = 4, c = createCanvas(w * S, h * S), x = c.getContext('2d');
  x.scale(S, S); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  const top = 4, g = (h - 8) / 3, ys = [top, top + g, top + 2 * g, top + 3 * g];
  ys.forEach((y, i) => { x.strokeStyle = i === 2 ? '#dc2626' : '#94a3b8'; x.lineWidth = i === 2 ? 1.1 : 0.8; x.setLineDash(i === 1 ? [4, 3] : []); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); });
  if (word) {
    x.font = '100px Hand';
    let px = 100 * g / x.measureText('x').actualBoundingBoxAscent;
    x.font = `${px}px Hand`;
    const tw = x.measureText(word).width;
    x.save(); x.translate(10, ys[2]);
    if (tw > w - 20) x.scale((w - 20) / tw, 1);
    x.fillStyle = '#a3a3a3'; x.fillText(word, 0, 0); x.restore();
  }
  return new ImageRun({ type: 'png', data: c.toBuffer('image/png'), transformation: { width: w, height: h } });
}

// 挖字母：n＝挖幾個；回傳 { shown, letters, index }（不挖第一個字母，優先挖母音）
export function blankLetters(word, n) {
  const a = [...word], start = word.includes(' ') ? word.lastIndexOf(' ') + 1 : 0;
  const ok = a.map((ch, i) => i).filter((i) => i > 0 && /[a-z]/i.test(a[i]) && a[i - 1] !== ' ');
  const vowels = ok.filter((i) => /[aeiou]/.test(a[i]));
  const pick = [];
  const add = (i) => { if (i != null && pick.length < n && !pick.some((j) => Math.abs(j - i) < 2)) pick.push(i); };
  vowels.filter((i) => i >= start).forEach(add); vowels.forEach(add); [...ok].reverse().forEach(add);
  if (!pick.length) pick.push(a.length - 1);
  pick.sort((x, y) => x - y);
  return { shown: a.map((ch, i) => (pick.includes(i) ? '__' : ch)).join(word.length > 11 ? '' : ' ').replace(/ {3}/g, '    '), letters: pick.map((i) => a[i]), index: pick };
}
// "The [lion] is big." → { before, answer, after }
export function splitTarget(s, label, warnings) {
  const m = String(s || '').match(/^([\s\S]*?)\[([^\]]+)\]([\s\S]*)$/);
  if (!m) { warnings.push(`「${label}」的句子沒有用 [ ] 標出目標字`); return { before: s || '', answer: label, after: '' }; }
  return { before: m[1], answer: m[2], after: m[3] };
}
// 中文裡用 [ ] 標目標詞 → 粗體底線
export const zhRuns = (s, size = 24) => String(s || '').split(/(\[[^\]]+\])/).filter(Boolean).map((x) => (x[0] === '[' ? t(x.slice(1, -1), { size, bold: true, underline: {} }) : t(x, { size })));
