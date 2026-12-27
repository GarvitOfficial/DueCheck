import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
global.window = global;
require('./data.js');
require('./rules.js');
require('./extract.js');

const set = require('./eval-set.js');
const model = require('./model-results.json');
const ids = model.map((m) => m.id);
const fields = ['age', 'marital_status', 'area', 'state', 'land_acres', 'income_annual', 'caste', 'has_lpg'];

function score(gold, got) {
  if (gold === null || gold === undefined) return got === null || got === undefined ? 1 : 0;
  if (typeof gold === 'number' && typeof got === 'number') {
    if (gold >= 1000) return Math.abs(got - gold) <= gold * 0.1 ? 1 : 0;
    if (gold <= 2) return Math.abs(got - gold) <= 0.25 ? 1 : 0;
    return got === gold ? 1 : 0;
  }
  return String(gold) === String(got) ? 1 : 0;
}

const rows = {};
let base = 0, mod = 0, total = 0;

for (const item of set.filter((s) => ids.includes(s.id))) {
  const b = YOGYA.EXTRACT.offline(item.text).profile;
  const m = model.find((x) => x.id === item.id).profile;
  for (const key of [...fields, 'children_count']) {
    const gold = key === 'children_count' ? item.gold.children_count : item.gold[key];
    const gotB = key === 'children_count' ? (b.children || []).length : b[key];
    const gotM = key === 'children_count' ? (m.children || []).length : m[key];
    rows[key] = rows[key] || { b: 0, m: 0, n: 0 };
    rows[key].n += 1;
    rows[key].b += score(gold, gotB);
    rows[key].m += score(gold, gotM);
    base += score(gold, gotB);
    mod += score(gold, gotM);
    total += 1;
  }
}

for (const [key, r] of Object.entries(rows)) {
  console.log(`${key.padEnd(16)} keyword ${r.b}/${r.n}   model ${r.m}/${r.n}`);
}
console.log(`all fields       keyword ${base}/${total}   model ${mod}/${total}`);
