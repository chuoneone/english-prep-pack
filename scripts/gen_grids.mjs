#!/usr/bin/env node
// 拼圖生圖＋裁切：讀 images.json，用 agy（Antigravity CLI）一次生一張多格拼圖，再用 split_grid.mjs 裁成單張
// 用法：node gen_grids.mjs <images.json> <工作資料夾(放大圖)> [--only g1,g3] [--jobs 4] [--model <agy models 列出的模型>]
// images.json：{ "outDir": "img", "groups": [ { "style": "…", "cols": 3, "rows": 2, "square": true, "ratio": "3:2", "prefix": "v", "cells": [ { "name": "lion", "desc": "一隻獅子" } ] } ] }
//   改用別的生圖工具時：--dump prompts.json 只輸出提示詞（陣列，順序固定）；圖生好後 --crop images.txt（每行一張大圖路徑，同順序）只裁切
//   cells 會自動依 cols×rows 分成多張拼圖；已經有的圖不重生（要重生就先刪掉該張 png，或用 --force）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const VAL = ['--only', '--jobs', '--model', '--dump', '--crop'];
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [cfgPath, workDir] = argv.filter((a, i) => !a.startsWith('--') && !VAL.includes(argv[i - 1]));
if (!cfgPath || !workDir) { console.error('用法：node gen_grids.mjs <images.json> <工作資料夾> [--only g1] [--jobs 4] [--force]'); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, ''));
const outDir = path.resolve(path.dirname(cfgPath), cfg.outDir || 'img');
const force = argv.includes('--force');
const only = opt('--only', '') ? opt('--only', '').split(',') : null;
const model = opt('--model', '');
const has = (n) => fs.existsSync(path.join(outDir, n + '.png'));

const jobs = [];
cfg.groups.forEach((g, gi) => {
  const cells = g.cells.filter((c) => force || !has(c.name));
  const per = g.cols * g.rows;
  for (let i = 0; i < cells.length; i += per) jobs.push({ id: `${g.prefix || 'g' + (gi + 1)}${i / per + 1}`, g, cells: cells.slice(i, i + per) });
});
const todo = jobs.filter((j) => !only || only.includes(j.id));
console.log(`要生 ${todo.length} 張拼圖（${todo.reduce((n, j) => n + j.cells.length, 0)} 格）`);

function prompt({ g, cells }) {
  let { cols, rows } = g;
  const per = cols * rows;
  const list = Array.from({ length: per }, (_, i) => `${i + 1}. ${cells[i] ? cells[i].desc : '這一格完全空白（純白）'}`).join('；');
  return `請生成一張圖片並存成 grid.png（橫式 ${g.ratio || '3:2'}）：一張 ${cols} 欄 × ${rows} 列的拼圖，共 ${per} 格大小相同的${g.square ? '正方形' : '橫式'}插圖，格與格之間用寬白色間隔分開，每格是獨立的一張插圖${g.square ? '，主體置中、白色乾淨背景' : ''}。風格：${g.style}。由左到右、由上往下：${list}。所有格子絕對不要出現任何中文字、英文字母、數字、對話框或編號。`;
}
const isImg = (f) => /\.(png|jpe?g|webp)$/i.test(f);
const newest = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(isImg).map((f) => path.join(dir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] : null;

function crop(job, img) {
  const names = Array.from({ length: job.g.cols * job.g.rows }, (_, i) => job.cells[i]?.name || `_blank${i}`);
  const a = [path.join(HERE, 'split_grid.mjs'), img, outDir, '--cols', job.g.cols, '--rows', job.g.rows, '--names', names.join(',')].map(String);
  if (job.g.square) a.push('--square');
  try { execFileSync(process.execPath, a, { stdio: 'pipe' }); } catch (e) { console.log(`✗ ${job.id} 裁切失敗 ${e.stderr}`); return false; }
  names.filter((n) => n.startsWith('_blank')).forEach((n) => fs.rmSync(path.join(outDir, n + '.png'), { force: true }));
  console.log(`✓ ${job.id} ${names.filter((n) => !n.startsWith('_')).join('、')}`);
  return true;
}
if (opt('--dump')) { fs.writeFileSync(opt('--dump'), JSON.stringify(todo.map(prompt), null, 1), 'utf8'); console.log(todo.map((j) => j.id).join(' ')); process.exit(0); }
if (opt('--crop')) {
  const files = fs.readFileSync(opt('--crop'), 'utf8').split(/\r?\n/).filter(Boolean);
  if (files.length !== todo.length) { console.error(`圖 ${files.length} 張、拼圖 ${todo.length} 張，數量不同，先確認順序`); process.exit(1); }
  process.exit(todo.map((j, i) => crop(j, files[i])).every(Boolean) ? 0 : 1);
}

function run(job) {
  return new Promise((resolve) => {
    const dir = path.join(workDir, job.id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const t0 = Date.now();
    let out = '';
    const p = spawn('agy', ['-p', prompt(job), ...(model ? ['--model', model] : []), '--output-format', 'json', '--print-timeout', '4m'], { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
    p.on('error', (e) => { console.log(`✗ ${job.id} ${e.message}`); resolve(false); });
    p.on('close', () => {
      let img = newest(dir);
      const cid = out.match(/"conversation_id"\s*:\s*"([^"]+)"/)?.[1];
      if (!img && cid) img = newest(path.join(os.homedir(), '.gemini', 'antigravity-cli', 'brain', cid));
      const sec = Math.round((Date.now() - t0) / 1000);
      if (!img) { console.log(`✗ ${job.id}（${sec} 秒）沒有圖：${out.slice(0, 400)}`); return resolve(false); }
      if (!crop(job, img)) return resolve(false);
      console.log(`  （${sec} 秒）`);
      resolve(true);
    });
  });
}
const queue = [...todo];
let fail = 0;
await Promise.all(Array.from({ length: Number(opt('--jobs', 4)) }, async () => { while (queue.length) if (!(await run(queue.shift()))) fail++; }));
console.log(fail ? `⚠ ${fail} 張失敗，直接重跑同一個指令會只補缺的圖` : '全部完成');
