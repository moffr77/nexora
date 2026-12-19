/* Every book name the worker shows must equal the catalog's name, letter for letter.
   A student who opens "الفيزياء" and finds another subject stops trusting the whole app.
   Run: node tests/book_names.test.mjs [path-to-worker-build]
*/
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const BUILD = process.argv[2] || path.join(here, '..', 'worker', 'worker.build.js');
const CAT = path.join(here, '..', 'app', 'data', 'catalog.json');

const src = fs.readFileSync(BUILD, 'utf8');
const m = src.match(/var BOOKMETA\s*=\s*(\{[\s\S]*?\});/);
if (!m) { console.log('FAIL: no BOOKMETA in ' + BUILD); process.exit(1); }
const META = JSON.parse(m[1]);
const CATALOG = JSON.parse(fs.readFileSync(CAT, 'utf8'));

const catName = {}, catId = new Set();
for (const b of CATALOG) { catId.add(b.id); catName[b.id] = b.s; }

const bad = [], extra = [], missing = [];
for (const id of Object.keys(META)) {
  if (!catId.has(id)) { extra.push(id); continue; }
  const shown = String(META[id][2] ?? '');
  if (shown !== catName[id]) bad.push({ id, shown, catalog: catName[id] });
}
for (const id of catId) if (!(id in META)) missing.push(id);

if (bad.length) {
  console.log('FAIL: ' + bad.length + ' book name(s) differ from the catalog');
  bad.slice(0, 8).forEach(b => console.log('  ' + b.id + '\n    worker : ' + JSON.stringify(b.shown) + '\n    catalog: ' + JSON.stringify(b.catalog)));
}
if (extra.length) { console.log('FAIL: ' + extra.length + ' id(s) in BOOKMETA are not in the catalog'); extra.slice(0, 8).forEach(x => console.log('  ' + x)); }
if (missing.length) { console.log('FAIL: ' + missing.length + ' catalog book(s) missing from BOOKMETA'); missing.slice(0, 8).forEach(x => console.log('  ' + x)); }

const ok = !bad.length && !extra.length && !missing.length;
console.log('RESULT: ' + (ok ? 'PASS ' + Object.keys(META).length + ' names match the catalog' : 'FAIL'));
process.exit(ok ? 0 : 1);
