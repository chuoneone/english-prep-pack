#!/usr/bin/env node
// 字族／易混字心智圖：JSON（可放多張）→ A4 橫式 PDF，一張一檔
// 用法：node build_wordmap.mjs <maps.json> <輸出資料夾> [--answers] [--only at,ug]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readJson, resolveFrom, safeName, esc, fontUrl, htmlToPdf } from './lib/common.mjs';

const args = process.argv.slice(2);
const oi = args.indexOf('--only');
const only = oi >= 0 ? args[oi + 1].split(',') : null;
const answers = args.includes('--answers');
const [jsonPath, outDir] = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--only');
if (!jsonPath || !outDir) { console.error('用法：node build_wordmap.mjs <maps.json> <輸出資料夾> [--answers] [--only id]'); process.exit(1); }
const { maps } = readJson(jsonPath);
const warnings = [];
const mark = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<b class="hot">$1</b>');
const plain = (s) => s.replace(/[[\]]/g, '');

function node(m, w, side) {
  const word = plain(w.word);
  let f = resolveFrom(jsonPath, w.image || `img/${word.replace(/ /g, '_')}.png`);
  if (!fs.existsSync(f) && fs.existsSync(f.replace(/\.png$/i, '.svg'))) f = f.replace(/\.png$/i, '.svg'); // 沒有 png 就用同名 svg
  const has = fs.existsSync(f);
  if (!has) warnings.push(`${m.id}：找不到「${word}」的圖`);
  if (!/\[[^\]]+\]/.test(w.sentence)) warnings.push(`${m.id}：「${word}」的句子沒有用 [ ] 標出要挖空的字`);
  const s = esc(w.sentence).replace(/\[([^\]]+)\]([.,?!]*)/, (_, x, end) => `<span style="white-space:nowrap"><span class="blank" style="min-width:${Math.max(4, x.length * 0.85 + 1.4)}em">${x}</span>${end}</span>`);
  return `<div class="node" data-side="${side}"><div class="img">${has ? `<img src="${pathToFileURL(f).href}">` : ''}</div>
  <div class="txt"><p class="w">${mark(w.word)}<span class="zh">${esc(w.zh)}</span></p>${w.note ? `<p class="note">${mark(w.note)}</p>` : ''}<p class="s">${s}</p><p class="sz">${esc(w.sentenceZh)}</p></div></div>`;
}
const page = (m) => {
  const n = m.words.length, h = Math.floor(n / 2);
  const L = m.words.slice(0, h), R = m.words.slice(h, h * 2), B = n % 2 ? m.words[n - 1] : null;
  return `<!DOCTYPE html><html lang="zh-TW"><head><meta charset="UTF-8"><style>
@font-face{font-family:Iansui;src:url('${fontUrl('Iansui-Regular.ttf')}')}
*{box-sizing:border-box;margin:0;padding:0}@page{size:A4 landscape;margin:0}
html,body{width:297mm;height:209mm;overflow:hidden;background:#fff}
body{display:flex;align-items:center;justify-content:center;font-family:'Comic Sans MS','Iansui',sans-serif;color:#1f2937}
#ws{width:1060px;height:740px;border:2px solid #000;border-radius:12px;padding:20px 24px;display:flex;flex-direction:column}
.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:8px}
h1{font-size:27px;font-weight:400}.meta{font-size:17px}.meta span{margin-left:20px}.tip{font-size:18px;margin-bottom:8px}
#area{position:relative;flex:1;min-height:0}#lines{position:absolute;inset:0;width:100%;height:100%}
#nodes{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px}
.row{flex:1;min-height:0;display:flex;justify-content:space-between}.col{width:408px;display:flex;flex-direction:column;justify-content:space-around;gap:8px}
.mid{flex:1;display:flex;align-items:center;justify-content:center}
#center{width:150px;height:150px;border-radius:50%;border:4px solid #1e293b;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;z-index:1}
#center .big{font-size:${m.center.length > 4 ? 26 : 46}px;font-weight:700;color:#dc2626;line-height:1.1}#center .snd{font-size:17px;margin-top:4px;padding:0 8px}
.bottom{display:flex;justify-content:center}.bottom .node{width:430px}
.node{display:flex;gap:10px;align-items:center;background:#fff;border:2px solid #94a3b8;border-radius:14px;padding:8px 10px;z-index:1}
.img{width:104px;height:104px;flex-shrink:0;display:flex;align-items:center;justify-content:center}.img img{max-width:100%;max-height:100%}
.txt{flex:1;min-width:0}.w{font-size:31px;line-height:1.15}.hot{color:#dc2626;text-decoration:underline;text-underline-offset:4px}
.zh{font-size:19px;margin-left:12px}.note{font-size:15px;line-height:1.35;color:#334155}.s{font-size:18px;line-height:1.65;margin-top:2px}.sz{font-size:15px;color:#475569}
.blank{display:inline-block;border-bottom:2px solid #000;text-align:center;line-height:1.25;color:${answers ? '#dc2626' : 'transparent'}}
</style></head><body><div id="ws"><div class="head"><h1>${esc(m.title)}</h1><div class="meta"><span>班級：＿＿＿＿</span><span>姓名：＿＿＿＿＿＿</span></div></div>
<p class="tip">${mark(m.tip)}</p>
<div id="area"><svg id="lines"></svg><div id="nodes"><div class="row"><div class="col">${L.map((w) => node(m, w, 'left')).join('')}</div><div class="mid"><div id="center"><span class="big">${esc(m.center)}</span><span class="snd">${esc(m.sound || '')}</span></div></div><div class="col">${R.map((w) => node(m, w, 'right')).join('')}</div></div>${B ? `<div class="bottom">${node(m, B, 'bottom')}</div>` : ''}</div></div></div>
<script>function draw(){const A=document.getElementById('area').getBoundingClientRect(),b=e=>{const r=e.getBoundingClientRect();return{l:r.left-A.left,r:r.right-A.left,t:r.top-A.top,b:r.bottom-A.top}},c=b(document.getElementById('center')),x=(c.l+c.r)/2,y=(c.t+c.b)/2;
document.getElementById('lines').innerHTML=[...document.querySelectorAll('.node')].map(n=>{const k=b(n),s=n.dataset.side,X=s=='left'?k.r:s=='right'?k.l:(k.l+k.r)/2,Y=s=='bottom'?k.t:(k.t+k.b)/2;return'<path d="M'+x+','+y+' Q'+(s=='bottom'?x:(x+X)/2)+','+Y+' '+X+','+Y+'" fill="none" stroke="#94a3b8" stroke-width="3" stroke-dasharray="9,7"/>'}).join('')}document.fonts.ready.then(draw);draw();</script></body></html>`;
};
fs.mkdirSync(outDir, { recursive: true });
for (const m of maps.filter((x) => !only || only.includes(x.id))) {
  if (m.words.length < 2 || m.words.length > 6) throw new Error(`${m.id} 要 2～6 個字`);
  const base = path.join(outDir, safeName(m.fileName) + (answers ? '_教師版' : ''));
  fs.writeFileSync(base + '.html', page(m), 'utf8');
  htmlToPdf(base + '.html', base + '.pdf');
  fs.rmSync(base + '.html');
  console.log('✓ ' + base + '.pdf');
}
for (const w of new Set(warnings)) console.log('⚠ ' + w);
