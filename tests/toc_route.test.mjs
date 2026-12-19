/* The book's index must never be served as the answer to a topic question.
   Run: node tests/toc_route.test.mjs [path-to-worker-build]
   Three assertions, all on the real worker code (no stub of the branch):
     (a) a topic question in a book that HAS a lesson map is never answered with a bare index
     (b) an explicit index question IS answered with the index
     (c) the reply to a topic question is not equal to the first ten lessons
*/
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const MOD = process.argv[2] || path.join(here, '..', 'worker', 'worker.build.js');
const W = await import(MOD);

const MAP = { 'Book_X': [
  { title: 'الدرس الأول قيم تحمي شبابنا', from: 14, to: 19 },
  { title: 'الدرس الثاني اغلي من الذهب', from: 20, to: 35 },
  { title: 'الدرس الثالث الصداقه', from: 36, to: 48 },
] };
const PAGE = 'هذه صفحة عن موضوع آخر تماما لا علاقة لها بالسؤال المطروح. '.repeat(12);

const env = { SEED_TOKEN: 'nexora-seed-2026', NEXORA_KV: { get: async k => {
  if (k === 'lessons_all') return JSON.stringify(MAP);
  if (k.startsWith('lessons:')) return MAP[k.slice(8)] ? JSON.stringify(MAP[k.slice(8)]) : null;
  if (k.startsWith('book:')) return JSON.stringify([{ p: 14, t: PAGE }, { p: 20, t: PAGE }]);
  return null;
} }, AI: { run: async () => ({ response: 'x' }) } };

async function ask(q) {
  const r = await W.default.fetch({ url: 'https://x/v1/chat', method: 'POST',
    json: async () => ({ bookId: 'Book_X', q, mode: 'chat', history: [] }) }, env, {});
  return await r.json();
}
const isBareToc = a => /ودروسه/.test(a) && !/— — —/.test(a);
let fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'FAIL') + ': ' + name + (ok ? '' : '  <- ' + extra)); if (!ok) fail++; };

const a = await ask('اشرحلي الهمزة المتطرفة في آخر الكلمة');
check('a topic question never gets a bare index', !isBareToc(a.answer || ''), (a.answer || '').slice(0, 120));
check('a topic question keeps the honest refusal above the block', /مش لاقي|مش هقدر/.test(a.answer || ''), (a.answer || '').slice(0, 120));

const b = await ask('وريني فهرس الكتاب');
check('an index question is answered with the index', /ودروسه/.test(b.answer || ''), (b.answer || '').slice(0, 120));

const c = await ask('طريقة عمل الكشري بالبشاميل');
const firstTen = MAP['Book_X'].map(l => '• ' + l.title).join('\n');
check('the reply is not the lesson list', (c.answer || '').trim() !== firstTen && !isBareToc(c.answer || ''), (c.answer || '').slice(0, 120));

console.log(fail ? 'RESULT: FAIL ' + fail : 'RESULT: PASS 4/4');
process.exit(fail ? 1 : 0);
