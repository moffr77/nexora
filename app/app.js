const API = 'https://nexora-api.moffr77.workers.dev';
const CHAT_API = 'https://nexora-beta.moffr77.workers.dev';
const ENGINE = 'beta2';
const IX_IDS = ["Edu_media_prep3_t1", "Islamic_religion_prep3_t1", "Cristian_Prp3_Tr1", "Theatre_Edu_prep3_t1", "Social_studies_prep3_t1", "Math_Ar_prep3_t1", "Science_AR_Prp3_Tr1", "ICT_ARABIC_Prp3_TR1", "English_language_prep3_t1", "Arabic_language_prep3_t1", "Math_EN_prep3_t1", "Science_EN_Prp3_TR1", "ICT_EN_Prp3_TR1", "Math_fr_prep3_t1", "Science_FR_Prp3_TR1", "English_sec_lang_prep3_t1", "Islamic_religion_Sec3", "Christian_religion_Sec3", "National_Education_Sec3_tr1", "Biology_ARABIC_Sec3", "Statistics_Arabic_Sec3", "History_Sec3", "Geography_Sec3", "pure_Mathematics_ARABIC_Sec3", "applied_Mathematics_ARABIC_Sec3", "Physics_Arabic_Sec3", "Chemistry_Arabic_Sec3", "English_language_Sec3_tr1", "Arabic_language_Sec3", "Arabic_language_Story_Sec3", "Arabic_language_NAHO_Sec3", "ICT_AR_Sec3", "Psychology_Sociology_Sec3", "Biology_English_Sec3", "Statistics_English_Sec3", "pure_Mathematics_ENGLISH_Sec3", "applied_Mathematics_ENGLISH_Sec3", "Physics_English_Sec3", "Chemistry_English_Sec3", "ICT_EN_Sec3", "Biology_FR_Sec3", "Statistics_Fr_Sec3", "pure_Mathematics_FRENCH_Sec3", "applied_Mathematics_FRENCH_Sec3", "Physics_French_Sec3", "Chemistry_FR_Sec3", "Premiere_langue_francaise_SB_Sec3", "Premiere_langue_francaise_Story_Sec3", "Premiere_langue_francaise_WB_Sec3", "Deutsch_language_Sec3", "Espanol_language_Sec3", "English_Second_Language_SEC3_Tr1", "Italiano_language_Sec3", "Une_deuxieme_langue_francaise_Sec3"];
const STAGES = [
  { id: 'primary', name: 'الابتدائي', ico: '🎒', grades: ['primary-1','primary-2','primary-3','primary-4','primary-5','primary-6'] },
  { id: 'prep', name: 'الإعدادي', ico: '📗', grades: ['prep-1','prep-2','prep-3'] },
  { id: 'sec', name: 'الثانوي', ico: '🎓', grades: ['sec-1','sec-2','sec-2-baccalaureate','sec-3'] },
  { id: 'kg', name: 'رياض أطفال', ico: '🧸', grades: ['kg'] }
];
const GNAME = {
  'kg': 'KG1 و KG2',
  'primary-1': 'الأول الابتدائي', 'primary-2': 'الثاني الابتدائي', 'primary-3': 'الثالث الابتدائي',
  'primary-4': 'الرابع الابتدائي', 'primary-5': 'الخامس الابتدائي', 'primary-6': 'السادس الابتدائي',
  'prep-1': 'الأول الإعدادي', 'prep-2': 'الثاني الإعدادي', 'prep-3': 'الثالث الإعدادي',
  'sec-1': 'الأول الثانوي', 'sec-2': 'الثاني الثانوي', 'sec-2-baccalaureate': 'الثاني الثانوي — البكالوريا', 'sec-3': 'الثالث الثانوي'
};
const ICON = { core: '📘', english: '🔤', french: '🇫🇷' };
const ORD = { 'الأول': '1', 'الثاني': '2', 'الثالث': '3', 'الرابع': '4', 'الخامس': '5', 'السادس': '6' };
function shortGrade(g) {
  return (GNAME[g] || g)
    .replace(/الأول|الثاني|الثالث|الرابع|الخامس|السادس/g, function (m) { return ORD[m]; })
    .replace('الابتدائي', 'ابتدائي').replace('الإعدادي', 'إعدادي')
    .replace('الثانوي', 'ثانوي').replace('البكالوريا', 'بكالوريا');
}

function ixCount(list){ return list.filter(function(b){return b.ix;}).length; }
function bookCount(n){ return n + ' ' + (n === 1 ? 'كتاب جاهز' : (n === 2 ? 'كتابين جاهزين' : (n <= 10 ? 'كتب جاهزة' : 'كتاب جاهز'))); }
function stageBooks(s){ return CAT.filter(function(b){ return s.grades.indexOf(b.g)>=0; }); }
function stagedCount(){ return STAGES.reduce(function(a,s){ return a + ixCount(stageBooks(s)); }, 0); }

let CAT = [], S = { stage: null, grade: null, book: null, mode: 'chat', msgs: [], folio: null };
const $ = (s) => document.querySelector(s);
const app = $('#app');

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.remove('hidden');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 3200);
}
/* Latin digits only: the Arabic-Indic zero is a dot, so «100» and «10» look identical at small sizes */
function ar(v) { return String(v == null ? '' : v); }
/* a number is a number: zero shows as 0, the same way every other count does */
function num(v) { const n = Number(v) || 0; return ar(n); }
function arabize(root) {
  try {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        const p = n.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = (p.nodeName || '').toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'textarea' || tag === 'input' || tag === 'code' || tag === 'pre') return NodeFilter.FILTER_REJECT;
        return /[0-9]/.test(n.nodeValue || '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    let n;
    while ((n = w.nextNode())) n.nodeValue = ar(n.nodeValue);
  } catch (e) {}
}
/* ---------- inline SVG icon set (no emoji, no font dependency) ---------- */
const ICONS = {
  bag: '<path d="M7.4 9.4a4.6 4.6 0 0 1 9.2 0v9.4a1.8 1.8 0 0 1-1.8 1.8H9.2a1.8 1.8 0 0 1-1.8-1.8z"/><path d="M9.9 9.4V7.2a2.1 2.1 0 0 1 4.2 0v2.2"/><path d="M9.2 13.1h5.6v3.9H9.2z"/>',
  book: '<path d="M6.6 4h9.8a2 2 0 0 1 2 2v14.2H8.6a2 2 0 0 1-2-2z"/><path d="M6.6 4v14.2"/><path d="M9.4 8.6h6M9.4 12h6M9.4 15.4h4"/>',
  cap: '<path d="M3 9.2 12 5l9 4.2-9 4.2z"/><path d="M7 11.2v5.3c0 1.6 2.2 2.8 5 2.8s5-1.2 5-2.8v-5.3"/>',
  blocks: '<rect x="3.8" y="3.8" width="7.4" height="7.4" rx="1.8"/><rect x="12.8" y="3.8" width="7.4" height="7.4" rx="1.8"/><rect x="3.8" y="12.8" width="7.4" height="7.4" rx="1.8"/><rect x="12.8" y="12.8" width="7.4" height="7.4" rx="1.8"/>',
  lang: '<path d="M4 6h9"/><path d="M8.5 6V4"/><path d="M6 6c0 4.2 2.6 7.6 6.2 9"/><path d="M11.4 6c-.6 4.2-3.1 7.4-6.4 9"/><path d="M13 20l4-9 4 9"/><path d="M14.6 16.6h4.8"/>',
  flag: '<path d="M6.5 21V3.5"/><path d="M6.5 4.4h10.8l-2 4.2 2 4.2H6.5z"/>',
  chat: '<path d="M20 14.5a3 3 0 0 1-3 3H9.6L4.6 21V6.5a3 3 0 0 1 3-3H17a3 3 0 0 1 3 3z"/><circle cx="8.8" cy="10.4" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="10.4" r="1" fill="currentColor" stroke="none"/><circle cx="15.2" cy="10.4" r="1" fill="currentColor" stroke="none"/>',
  note: '<path d="M4.4 19.6l.9-4 10.4-10.4a2.3 2.3 0 0 1 3.2 3.2L8.5 18.7z"/><path d="M14.4 6.6l3.2 3.2"/>',
  target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
  star: '<path d="M12 3.6l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.5l-5.4 2.9 1-6.1L3.2 10l6.1-.9z"/>',
  starFill: '<path d="M12 3.6l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.5l-5.4 2.9 1-6.1L3.2 10l6.1-.9z" fill="currentColor"/>',
  books: '<rect x="3.2" y="4" width="5.6" height="16" rx="1.4"/><rect x="9.6" y="4" width="5.6" height="16" rx="1.4"/><path d="M16.6 5.4l4.2 1.1-3.4 13.4-4.2-1.1"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M20.2 20.2l-4.6-4.6"/>',
  help: '<circle cx="12" cy="12" r="8.2"/><path d="M9.4 9.6a2.7 2.7 0 1 1 3.8 2.5c-.7.3-1.2 1-1.2 1.8v.4"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
  chart: '<path d="M4 4v16h16"/><rect x="7" y="12.4" width="3" height="4.6" rx="1"/><rect x="12" y="8.6" width="3" height="8.4" rx="1"/><rect x="17" y="14.4" width="3" height="2.6" rx="1"/>',
  check: '<path d="M5 12.6l4.6 4.6L19 7"/>',
  checkCircle: '<circle cx="12" cy="12" r="8.2"/><path d="M8.3 12.3l2.6 2.6 4.9-5.2"/>',
  refresh: '<path d="M20.2 12a8.2 8.2 0 1 1-2.4-5.8"/><path d="M20.2 3.8v5h-5"/>',
  close: '<path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8"/>',
  openbook: '<path d="M12 6.6C10.5 5.1 8 4.6 5 4.9V18c3-.3 5.5.2 7 1.7 1.5-1.5 4-2 7-1.7V4.9c-3-.3-5.5.2-7 1.7z"/><path d="M12 6.6v13.1"/>',
  globe: '<circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4"/><path d="M12 3.8c2.6 2.3 2.6 14.1 0 16.4-2.6-2.3-2.6-14.1 0-16.4z"/>',
  list: '<path d="M8.4 6.2h11.8M8.4 12h11.8M8.4 17.8h11.8"/><circle cx="4.6" cy="6.2" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.6" cy="17.8" r="1.2" fill="currentColor" stroke="none"/>',
  folder: '<path d="M3.4 7.2a2 2 0 0 1 2-2h3.9l2.1 2.6h7.2a2 2 0 0 1 2 2v8.6a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2z"/>',
  page: '<path d="M6.2 3.5h7.6l4.2 4.2v12.8H6.2z"/><path d="M13.8 3.5v4.4h4.4"/><path d="M9 12.4h6M9 16h4.4"/>',
  wifi: '<path d="M3.6 9a12.6 12.6 0 0 1 16.8 0"/><path d="M6.8 12.6a8 8 0 0 1 10.4 0"/><path d="M9.9 16.1a4.2 4.2 0 0 1 4.2 0"/><circle cx="12" cy="19.2" r="1.1" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4.1"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
  moon: '<path d="M20.2 14.8A8.6 8.6 0 0 1 9.2 3.8 8.6 8.6 0 1 0 20.2 14.8z"/>',
  send: '<path d="M20.6 3.4 10.3 13.7"/><path d="M20.6 3.4l-6.4 17.4-3.9-7.1-7.1-3.9z"/>',
  sparkle: '<path d="M12 3.2l1.9 4.8 4.8 1.9-4.8 1.9L12 16.6l-1.9-4.8L5.3 9.9l4.8-1.9z"/><path d="M18.2 15.4l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  dot: '<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/>'
};
const EMO = {
  '🎒': 'bag', '📗': 'book', '🎓': 'cap', '🧸': 'blocks', '📘': 'book', '🔤': 'lang', '🇫🇷': 'flag',
  '👋': 'sparkle', '💬': 'chat', '📝': 'note', '🎯': 'target', '⭐': 'star', '📚': 'books',
  '🎉': 'sparkle', '🔍': 'search', '🔎': 'search', '❓': 'help', '📊': 'chart', '✓': 'check',
  '✅': 'checkCircle', '★': 'starFill', '☆': 'star', '🔄': 'refresh', '✕': 'close', '📖': 'openbook',
  '🌐': 'globe', '📋': 'list', '🗂️': 'folder', '🗂': 'folder', '📄': 'page', '📡': 'wifi',
  '☀️': 'sun', '☀': 'sun', '🌙': 'moon', '➤': 'send', '❗': 'help', '✏️': 'note', '✏': 'note'
};
const EMO_RE = /([\u{1F1E6}-\u{1F1FF}][\u{1F1E6}-\u{1F1FF}])|([\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF]\uFE0F?)/u;
const EMO_RE_G = /([\u{1F1E6}-\u{1F1FF}][\u{1F1E6}-\u{1F1FF}])|([\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF]\uFE0F?)/gu;
function ic(name, cls) {
  const p = ICONS[name] || ICONS.dot;
  return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + '</svg>';
}
function deEmoji(root) {
  try {
    if (!root) return;
    if (root.nodeType === 3) {
      if (!EMO_RE.test(root.nodeValue || '')) return;
      root.parentNode && swapEmojiNode(root);
      return;
    }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const list = [];
    let n; while ((n = w.nextNode())) { if (EMO_RE.test(n.nodeValue || '')) list.push(n); }
    list.forEach(swapEmojiNode);
  } catch (e) {}
}
function swapEmojiNode(node) {
  try {
    const t = node.nodeValue || '';
    if (!EMO_RE.test(t)) return;
    const frag = document.createDocumentFragment();
    let last = 0, m;
    EMO_RE_G.lastIndex = 0;
    while ((m = EMO_RE_G.exec(t))) {
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      const key = m[0];
      const name = EMO[key] || EMO[key.replace(/\uFE0F/g, '')] || 'dot';
      const span = document.createElement('span');
      span.className = 'icw';
      span.innerHTML = ic(name);
      frag.appendChild(span);
      last = m.index + key.length;
    }
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    node.parentNode && node.parentNode.replaceChild(frag, node);
  } catch (e) {}
}
function watchIcons() {
  try {
    deEmoji(document.body);
    let busy = false;
    new MutationObserver(function (muts) {
      if (busy) return;
      busy = true;
      try {
        muts.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes || [], function (nd) {
            if (nd.nodeType === 1) deEmoji(nd);
            else if (nd.nodeType === 3 && EMO_RE.test(nd.nodeValue || '')) swapEmojiNode(nd);
          });
        });
      } finally { busy = false; }
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
}

function watchNumbers() {
  try {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes || [], function (nd) {
          if (nd.nodeType === 1) arabize(nd);
          else if (nd.nodeType === 3 && /[0-9]/.test(nd.nodeValue || '')) nd.nodeValue = ar(nd.nodeValue);
        });
      });
    }).observe(app, { childList: true, subtree: true });
  } catch (e) {}
}
function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
function mathClean(t) {
  let x = String(t || '');
  x = x.replace(/\\\[([\s\S]*?)\\\]/g, ' $1 ').replace(/\\\(([\s\S]*?)\\\)/g, ' $1 ');
  x = x.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)');
  x = x.replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)');
  x = x.replace(/\\text\s*\{([^{}]*)\}/g, '$1');
  x = x.replace(/\\left|\\right/g, '');
  x = x.replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\\cdot/g, '·');
  x = x.replace(/\\pm/g, '±').replace(/\\approx/g, '≈').replace(/\\neq/g, '≠').replace(/\\leq/g, '≤').replace(/\\geq/g, '≥');
  x = x.replace(/\\Delta/g, 'Δ').replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β').replace(/\\theta/g, 'θ').replace(/\\pi/g, 'π').replace(/\\lambda/g, 'λ').replace(/\\mu/g, 'μ').replace(/\\omega/g, 'ω');
  x = x.replace(/\\rightarrow|\\to/g, '→').replace(/\\infty/g, '∞').replace(/\\%/g, '%');
  x = x.replace(/\\\\/g, ' ').replace(/\\[a-zA-Z]+/g, ' ');
  x = x.replace(/\$\$?([^$]*)\$\$?/g, ' $1 ');
  return x.replace(/[ \t]{2,}/g, ' ');
}

/* ---------- maths notation: 2^(x-2) becomes 2 raised to x-2, 27/125 becomes a
   stacked fraction, and every equation is an LTR island so Arabic text does not
   reorder it. Text stays plain in the data; the conversion happens at render. ---------- */
const MATH_AR = '\u0621-\u064A';
const MATH_RUN = new RegExp('[' + MATH_AR + '0-9A-Za-z\\.\\+\\-=×÷/\\(\\)\\^√π²³⁴⁵⁶⁷⁸⁹⁰±≤≥≠\u2212\\s]{3,}', 'g');
const MATH_ARWORD = new RegExp('[' + MATH_AR + ']{3,}', 'g');
const MATH_WORDS = {};
('جتا,ظا,جا,لو,س,ص,ع,ر,ك,ن,أ,ب,ج,د,هـ,ه,م,ت,ق,ح,و,ل,ف,ذ').split(',').forEach(function (w) { MATH_WORDS[w] = 1; });
function mathOnlyWords(run) {
  const w = run.match(MATH_ARWORD) || [];
  for (let i = 0; i < w.length; i++) if (!MATH_WORDS[w[i]]) return false;
  return true;
}
function mathFrac(n, d) {
  return '<span class=frac><span class=fn>' + n + '</span><span class=fd>' + d + '</span></span>';
}
function mathInline(s) {
  var L = '[\u0621-\u064A]';
  /* a parenthesised base: (س + 2)^6 · (أ + ب)^ن */
  s = s.replace(new RegExp('(\\([^()]{1,24}\\))\\^(\\-?[0-9]+|' + L + '|[A-Za-z]|\\([^()]{1,24}\\))', 'g'),
    function (m, a, b) { return a + '<sup>' + String(b).replace(/^\(|\)$/g, '') + '</sup>'; });
  /* a simple base: 3^(x+1) · 2^ك · س³^2 · ب^ك */
  s = s.replace(new RegExp('([0-9A-Za-z' + MATH_AR + '\\]\\)²³])\\^(\\-?[0-9]+|' + L + '|[A-Za-z])', 'g'), '$1<sup>$2</sup>');
  s = s.replace(new RegExp('([0-9A-Za-z' + MATH_AR + '\\]\\)²³])\\^\\(([^()]{1,24})\\)', 'g'), '$1<sup>$2</sup>');
  /* fractions: (3/5) · 27/125 · √3/2 · 1/32 */
  s = s.replace(/\(([0-9]{1,4})\/([0-9]{1,4})\)/g, function (m, a, b) { return '(' + mathFrac(a, b) + ')'; });
  s = s.replace(/(^|[^\d\/])(√?[0-9]{1,4})\/(√?[0-9]{1,4})(?![\d\/])/g, function (m, pre, a, b) {
    return pre + mathFrac(a, b);
  });
  return s;
}
function mathify(text) {
  if (!text) return text;
  const t = String(text);
  if (!/[=\^\u221A\/]/.test(t)) return t;
  let out = '', last = 0, m;
  MATH_RUN.lastIndex = 0;
  while ((m = MATH_RUN.exec(t)) !== null) {
    const run = m[0];
    out += mathInline(t.slice(last, m.index));
    const core = run.trim();
    const qualify = /[=\^\u00D7\u00F7\u221A]/.test(run) && mathOnlyWords(run) && core.length >= 3;
    if (qualify) {
      const lead = run.slice(0, run.length - run.replace(/^\s+/, '').length);
      const trail = run.slice(run.replace(/\s+$/, '').length);
      out += lead + '<bdi dir=ltr>' + mathInline(core) + '</bdi>' + trail;
    } else {
      out += mathInline(run);
    }
    last = m.index + run.length;
  }
  out += mathInline(t.slice(last));
  return out;
}
function restoreMath(h) {
  /* allow only the maths markup we generate ourselves: raised exponents,
     stacked fractions, and an LTR island so equations are not reordered */
  return h.replace(/&lt;(\/?)sup&gt;/g, '<$1sup>')
    .replace(/&lt;bdi dir=ltr&gt;/g, '<bdi dir="ltr">')
    .replace(/&lt;\/bdi&gt;/g, '</bdi>')
    .replace(/&lt;span class=frac&gt;/g, '<span class="frac">')
    .replace(/&lt;span class=fn&gt;/g, '<span class="fn">')
    .replace(/&lt;span class=fd&gt;/g, '<span class="fd">')
    .replace(/&lt;\/span&gt;/g, '</span>');
}
function escMath(t) { return restoreMath(esc(mathify(t))); }
function fmtInline(t) { return escMath(t); }
function fmt(t) {
  let h = escMath(mathClean(t));
  h = h.replace(/^###\s*(.+)$/gm, '<h4>$1</h4>').replace(/^\*\*(.+?)\*\*$/gm, '<h4>$1</h4>');
  h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const lines = h.split('\n').map(l => {
    const m = l.match(/^\s*[-•*]\s+(.*)$/);
    if (m) return '<li>' + m[1] + '</li>';
    const n = l.match(/^\s*[0-90-9]{1,2}\s*[-.)]\s+(.*)$/);
    return n ? '<li class="num">' + n[1] + '</li>' : l;
  });
  let out = '', inUl = false;
  lines.forEach(l => {
    if (l.startsWith('<li')) { if (!inUl) { out += '<ul>'; inUl = true; } out += l; }
    else { if (inUl) { out += '</ul>'; inUl = false; } out += l + '\n'; }
  });
  if (inUl) out += '</ul>';
  return out;
}

function save() { try { localStorage.setItem('nexora', JSON.stringify({ stage: S.stage, grade: S.grade, book: S.book && S.book.id })); } catch (e) {} }
function load() { try { return JSON.parse(localStorage.getItem('nexora') || '{}'); } catch (e) { return {}; } }

function chrome(bookMode) {
  const tb = $('#tabbar'), cp = $('#composer'), fb = $('#favBtn');
  if (tb) tb.classList.remove('hidden');
  if (cp) cp.classList.toggle('hidden', !bookMode);
  if (fb) fb.classList.toggle('hidden', !bookMode);
}

function bookLinkFor(id) {
  try {
    if (location.protocol === 'file:' || location.origin === 'null' || !location.origin) return API + '/app/#book=' + id;
    return location.origin + location.pathname + '#book=' + id;
  } catch (e) { return API + '/app/#book=' + id; }
}
function setHash(h) { try { history.replaceState(null, '', h || location.pathname); } catch (e) {} }

function setTop(showBack, bookUrl) {
  $('#backBtn').classList.toggle('hidden', !showBack);
  const bl = $('#bookLink');
  if (bookUrl) { bl.href = bookUrl; bl.classList.remove('hidden'); } else bl.classList.add('hidden');
}

/* ---------- views ---------- */
function viewStages() {
  S.stage = null; S.grade = null; S.book = null; S.view = null; save();
  setTop(false); chrome(false);
  $('#brandSub').textContent = 'مستقبلك التعليمي بين إيديك';
  app.innerHTML = `
    ${lsGet('nx_seen', 0) ? '' : `<div class="onboard" id="onboard">
      <b>أهلاً بيك في NEXORA 👋</b>
      <ul>
        <li>💬 اسأل أي سؤال وهتلاقي الإجابة من كتاب الوزارة نفسه مع رقم الصفحة.</li>
        <li>📝 «تلخيص» يلخّص الدرس، و🎯 «اختبار» يعملك أسئلة تختبر نفسك بيها.</li>
        <li>⭐ احفظ أي إجابة، و📝 اكتب ملاحظاتك، وكل ده هتلاقيه في «محفوظاتي».</li>
      </ul>
      <button class="mini" id="onboardOk">تمام، فهمت</button>
    </div>`}
    ${(function () {
      const last = lsGet('nx_last', null);
      const b = last ? CAT.find(function (x) { return x.id === last.book; }) : null;
      const st = streakDays();
      return `<div class="home-top">
        ${st ? `<span class="streak">${ic('sparkle')} ${ar(st)} يوم متواصل</span>` : ''}
        ${last && b ? `<button class="resume" id="resumeCard"><span class="ricon">${ic('openbook')}</span>
          <span class="rtext"><small>كمّل من حيث وقفت</small><b>${esc(last.title || b.s)}</b><em>${esc(b.s)} · ${rangeLabel(last)}</em></span>
          <span class="arrow">›</span></button>` : ''}
      </div>`;
    })()}
    <div class="hero">
      <span class="pill">📚 المناهج الرسمية 2026 / 2027</span>
      <h1>اختار مرحلتك وابدأ <b>تفهم</b> بجد</h1>
      <p>شرح من كتب الوزارة نفسها، بمصدر ورقم صفحة — مش كلام من دماغ حد.</p>
    </div>
    ${(function () {
      const g = goalGet(), t = todayCount(), pct = Math.min(100, Math.round(100 * t / g));
      return `<div class="goal-card">
        <div class="goal-top"><b>هدف النهاردة</b><span>${ar(t)} من ${ar(g)}</span></div>
        <div class="goal-bar"><i style="width:${pct}%"></i></div>
        <small>${t >= g ? 'خلصت هدف النهاردة 🎉 استمر كده' : 'فاضل ' + num(g - t) + ' نشاط على ما تخلص هدف النهاردة'}</small>
      </div>`;
    })()}
    <div class="section-title"><h2>المرحلة الدراسية</h2><span>${stagedCount()} كتاب مفهرس</span></div>
    ${recentGet().map(function (x) { return CAT.find(function (b) { return b.id === x.id; }); }).filter(Boolean).slice(0, 4).length ? `<div class="section-title"><h2>آخر ما فتحت</h2><span>كمّل من حيث ما وقفت</span></div>
    <div class="list">${recentGet().map(function (x) { return CAT.find(function (b) { return b.id === x.id; }); }).filter(Boolean).slice(0, 4).map(function (b) {
      const note = (recentGet().filter(function (y) { return y.id === b.id; })[0] || {}).note || '';
      return `<div class="row" data-rec="${b.id}"><div class="thumb">${ICON[b.grp] || '📘'}</div>
        <div class="meta"><b>${esc(b.s)}</b><small>${note ? 'آخر سؤال: ' + esc(note) : (GNAME[b.g] || b.g)}</small></div><span class="arrow">›</span></div>`;
    }).join('')}</div>` : ''}
    <div class="stage-grid">
      ${STAGES.map(s => {
        const n = ixCount(stageBooks(s));
        return `<button class="stage-card${n ? '' : ' off'}" data-stage="${s.id}" data-on="${n ? 1 : 0}">
        <span class="ico">${s.ico}</span><b>${s.name}</b>
        <small>${n ? bookCount(n) : 'لسه بيتفهرس'}</small>
        ${n ? '' : '<span class="badge soon">قريب</span>'}</button>`;
      }).join('')}
    </div>
    <div class="section-title"><h2>أدواتك</h2></div>
    <div class="list">
      <div class="row" id="goSearch"><div class="thumb">🔍</div><div class="meta"><b>ابحث في الكتب</b>
        <small>كل المواد والصفوف في مكان واحد</small></div><span class="arrow">›</span></div>
      <div class="row" id="goFavs"><div class="thumb">⭐</div><div class="meta"><b>محفوظاتي</b>
        <small>${favGet().length} كتاب · ${savedGet().length} إجابة</small></div><span class="arrow">›</span></div>
      <div class="row" id="goHelp"><div class="thumb">❓</div><div class="meta"><b>إزاي أستخدم التطبيق؟</b>
        <small>شرح سريع + إيه اللي شغال من غير نت</small></div><span class="arrow">›</span></div>
      <div class="row" id="goQuiz"><div class="thumb">🎯</div><div class="meta"><b>امتحن نفسك دلوقتي</b>
        <small>${(recentGet()[0] && (CAT.find(function (b) { return b.id === recentGet()[0].id; }) || {}).s) ? 'اختبار سريع على ' + esc((CAT.find(function (b) { return b.id === recentGet()[0].id; }) || {}).s) : 'افتح أي كتاب الأول'}</small></div><span class="arrow">›</span></div>
      <div class="row" id="goProg"><div class="thumb">📊</div><div class="meta"><b>تقدمي</b>
        <small>${(progGet().q || 0)} سؤال · ${streakDays()} يوم متواصل</small></div><span class="arrow">›</span></div>
    </div>`;
  const rc = $('#resumeCard');
  if (rc) rc.onclick = function () { resumeLesson(); };
  app.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => {
    if (b.dataset.on !== '1') { toast('المرحلة دي لسه بتتفهرس — قريب جدًا'); return; }
    S.stage = b.dataset.stage; save(); viewGrades();
  });
  const ob = $('#onboardOk');
  if (ob) ob.onclick = function () { lsSet('nx_seen', 1); const o = $('#onboard'); if (o) o.remove(); };
  app.querySelectorAll('[data-rec]').forEach(function (el) {
    el.onclick = function () {
      const b = CAT.find(function (x) { return x.id === el.dataset.rec; });
      if (!b) return;
      S.book = b; S.grade = b.g;
      S.stage = (STAGES.find(function (st) { return st.grades.indexOf(b.g) >= 0; }) || {}).id || S.stage;
      save(); viewBook();
    };
  });
  const gh = $('#goHelp');
  if (gh) gh.onclick = function () { viewHelp(); };
  const gq = $('#goQuiz');
  if (gq) gq.onclick = function () {
    const last = recentGet()[0];
    const bk = last ? CAT.find(function (b) { return b.id === last.id; }) : null;
    if (!bk) { toast('افتح أي كتاب الأول وبعدين امتحن نفسك'); viewSearch(); return; }
    S.book = bk; S.grade = bk.g; S.mode = 'quiz';
    S.stage = (STAGES.find(function (st3) { return st3.grades.indexOf(bk.g) >= 0; }) || {}).id || S.stage;
    save(); viewBook(); toast('اكتب اسم الدرس وأنا أعملك اختبار');
  };
  const gs = $('#goSearch'), gf = $('#goFavs'), gp = $('#goProg');
  if (gs) gs.onclick = () => viewSearch();
  if (gf) gf.onclick = () => viewFavs();
  if (gp) gp.onclick = () => viewProgress();
}

function viewGrades() {
  const st = STAGES.find(x => x.id === S.stage);
  setTop(true, null); chrome(false);
  app.innerHTML = `
    <div class="section-title"><h2>${st.name} — اختار الصف</h2></div>
    <div class="chips">${st.grades.map(g => {
      const n = ixCount(CAT.filter(b => b.g === g));
      return `<button class="chip ${S.grade === g ? 'on' : ''}${n ? '' : ' off'}" data-g="${g}" data-on="${n ? 1 : 0}">${GNAME[g] || g}${n ? '' : ' · قريب'}</button>`;
    }).join('')}</div>`;
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
    if (b.dataset.on !== '1') { toast('الصف ده لسه بيتفهرس — قريب جدًا'); return; }
    S.grade = b.dataset.g; save(); viewSubjects();
  });
}

function viewSubjects() {
  const books = CAT.filter(b => b.g === S.grade);
  const core = books.filter(b => b.grp === 'core');
  const other = books.filter(b => b.grp !== 'core');
  setTop(true, null); chrome(false);
  $('#brandSub').textContent = GNAME[S.grade] || '';
  const used = progGet().books || {};
  const bestScore = function (id) { return lsGet('nx_qbest_' + id, null); };
  const rowHtml = (b) => {
    const bs = bestScore(b.id);
    const badgeTxt = bs ? '✓ ' + ar(bs.r) + '/' + ar(bs.t) : (used[b.id] ? '✓ استخدمته' : (b.ix ? '' : 'قريب'));
    const badge = badgeTxt ? `<span class="badge soon">${badgeTxt}</span>` : '';
    const quizBtn = b.ix ? `<button class="mini qbtn" data-quickquiz="${b.id}">🎯 اختبر</button>` : '';
    return `<div class="row${b.ix ? '' : ' off'}" data-b="${b.id}" data-on="${b.ix ? 1 : 0}">
      <div class="thumb">${ICON[b.grp] || '📘'}</div>
      <div class="meta"><b>${esc(b.s)}</b><small>${b.p ? ar(b.p) + ' صفحة' : ''}</small></div>
      ${badge}${quizBtn}<span class="arrow">›</span></div>`;
  };
  const langs = [];
  if (books.some(function (b) { return b.grp === 'english'; })) langs.push(['english', 'إنجليزي']);
  if (books.some(function (b) { return b.grp === 'french'; })) langs.push(['french', 'فرنسي']);
  app.innerHTML = `
    <div class="section-title"><h2>المواد</h2><span>${bookCount(ixCount(books))}</span></div>
    ${langs.length ? `<div class="chips" id="langChips"><button class="chip on" data-lang="all">كل المواد</button>${langs.map(function (l) { return `<button class="chip" data-lang="${l[0]}">${l[1]}</button>`; }).join('')}</div>` : ''}
    <div class="list" id="subjList">${core.map(rowHtml).join('')}</div>
    ${other.length ? `<div class="section-title"><h2>لغات ومواد إضافية</h2></div>
      <div class="list" id="otherList">${other.map(rowHtml).join('')}</div>` : ''}`;
  const filterRows = function (lang) {
    const list = app.querySelector('#subjList');
    if (!list) return;
    list.innerHTML = (lang === 'all' ? core : books.filter(function (b) { return b.grp === lang; })).map(rowHtml).join('');
    list.querySelectorAll('[data-b]').forEach(function (el) { bindRow(el); });
    list.querySelectorAll('[data-quickquiz]').forEach(function (btn) { bindQuiz(btn); });
    const otherWrap = app.querySelector('#otherList');
    if (otherWrap && otherWrap.previousElementSibling) otherWrap.previousElementSibling.style.display = (lang === 'all' ? '' : 'none');
    if (otherWrap) otherWrap.style.display = (lang === 'all' ? '' : 'none');
  };
  const bindRow = function (el) {
    el.onclick = function () {
      if (el.dataset.on !== '1') { toast('الكتاب ده لسه بيتفهرس — قريب جدًا'); return; }
      S.book = CAT.find(function (b) { return b.id === el.dataset.b; }); save(); viewBook();
    };
  };
  const bindQuiz = function (btn) {
    btn.onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      const bk = CAT.find(function (x) { return x.id === btn.dataset.quickquiz; });
      if (!bk) return;
      S.book = bk; S.mode = 'quiz'; S.grade = bk.g; save();
      viewBook();
      toast('اكتب اسم الدرس وأنا أعملك اختبار');
    };
  };
  app.querySelectorAll('#langChips [data-lang]').forEach(function (el) {
    el.onclick = function () {
      app.querySelectorAll('#langChips .chip').forEach(function (c) { c.classList.toggle('on', c === el); });
      filterRows(el.dataset.lang);
    };
  });
  app.querySelectorAll('[data-quickquiz]').forEach(function (btn) {
    btn.onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      const bk = CAT.find(function (x) { return x.id === btn.dataset.quickquiz; });
      if (!bk) return;
      S.book = bk; S.mode = 'quiz'; S.grade = bk.g; save();
      viewBook();
      toast('اكتب اسم الدرس وأنا أعملك اختبار');
    };
  });
  app.querySelectorAll('[data-b]').forEach(el => el.onclick = () => {
    if (el.dataset.on !== '1') { toast('الكتاب ده لسه بيتفهرس — قريب جدًا'); return; }
    S.book = CAT.find(b => b.id === el.dataset.b); save(); viewBook();
  });
}

function viewBook() {
  const b = S.book;
  S.view = null;
  document.body.classList.remove('lesson-mode');
  S.msgs = convGet(b.id);
  S.showAll = false;
  S.level = null;
  recentTouch(b.id);
  setHash('#book=' + b.id);
  setTop(true, b.u);
  const fb = $('#favBtn');
  if (fb) { fb.classList.remove('hidden'); fb.innerHTML = ic(favHas(b.id) ? 'starFill' : 'star'); fb.onclick = function () { const on = favToggle(b.id); fb.innerHTML = ic(on ? 'starFill' : 'star'); toast(on ? 'اتحفظ في محفوظاتي' : 'اتشال من المحفوظات'); }; }
  $('#brandSub').textContent = b.s + ' · ' + shortGrade(b.g);
  chrome(true);
  document.querySelectorAll('.modechip').forEach(t => t.classList.toggle('on', t.dataset.mode === S.mode));
  renderChat();
}

const APP_VER = '1.5.1';
function cmpVer(a, b) {
  const pa = String(a || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
  const pb = String(b || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0) ? 1 : -1; }
  return 0;
}

async function checkUpdate() {
  try {
    if (typeof location === 'undefined' || location.protocol !== 'file:') return;
    const r = await fetch('https://api.github.com/repos/moffr77/nexora/releases/latest', { headers: { accept: 'application/vnd.github+json' } });
    if (!r || !r.ok) return;
    const j = await r.json();
    const tag = String((j && j.tag_name) || '').replace(/^v/, '');
    if (!tag || cmpVer(tag, APP_VER) <= 0) return;
    if (lsGet('nx_skipver', '') === tag) return;
    const bar = document.createElement('div');
    bar.className = 'upbar';
    bar.innerHTML = `<span>في نسخة أحدث (${esc(tag)})</span><a href="${esc(j.html_url || '')}" target="_blank" rel="noopener">نزّلها</a><button id="upX" aria-label="إغلاق">✕</button>`;
    const host = document.getElementById('offbar');
    if (!host || !host.parentNode) return;
    host.parentNode.insertBefore(bar, host.nextSibling);
    const x = bar.querySelector('#upX');
    if (x) x.onclick = function () { lsSet('nx_skipver', tag); bar.remove(); };
  } catch (e) {}
}
function linkPages(html, bookUrl) {
  if (!bookUrl) return html;
  return String(html).replace(/\(\s*ص\s*([0-9\u0660-\u0669]{1,3})\s*\)/g, function (all, num) {
    const n = String(num).replace(/[\u0660-\u0669]/g, function (d) { return String('0123456789'.indexOf(d)); });
    return `<a class="pg-inline" href="${bookUrl}#page=${n}" target="_blank" rel="noopener">ص ${n}</a>`;
  });
}
const QSTOP = ['اشرح','اشرحلي','اشرحلى','وضح','وضحلي','فسر','عرف','عرفني','قولي','قولى','ايه','إيه','ايه؟','هو','هي','ما','ماذا','لماذا','ليه','ازاي','إزاي','ازاى','كيف','هل','يعني','معنى','بين','الفرق','امثلة','مثال','عن','في','من','على','الى','إلى','مع','اللي','اللى','ده','دي','دا'];
function simplifyQ(q) {
  const words = String(q || '').replace(/[؟?،,.]/g, ' ').split(/\s+/).filter(Boolean);
  const kept = words.filter(function (w) { return QSTOP.indexOf(snorm(w)) < 0 && w.length > 2; });
  const out = kept.join(' ').trim();
  return out && out !== String(q).trim() ? out : '';
}
document.addEventListener('click', function (ev) {
  var q = ev.target && ev.target.closest ? ev.target.closest('.srcq') : null;
  if (!q) return;
  ev.preventDefault();
  var box = q.parentNode.querySelector('.srcnote');
  if (box) { box.remove(); return; }
  box = document.createElement('div');
  box.className = 'srcnote';
  var a = document.createElement('a');
  a.href = (S.book && S.book.u ? S.book.u : '') + '#page=' + q.getAttribute('data-page');
  a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'افتح الصفحة';
  box.textContent = (q.getAttribute('data-note') || '') + ' — ';
  box.appendChild(a);
  q.parentNode.appendChild(box);
});
function rangeLabel(l, folio) {
  /* the lesson map stores file pages. Showing them as «ص» made the header disagree with
     the reference further down the same screen, so it goes through the book's numbering
     and, when that is unknown, says plainly that these are pages of the file. */
  var f = folio || S.folio;
  if (f && l && l.from && l.to) {
    var a = l.from + f.off, b = l.to + f.off;
    if (a >= 1 && b >= a) return 'ص ' + ar(a) + ' – ' + ar(b) + (f.conf === 3 || f.conf === 2 ? '*' : '*');
  }
  if (l && l.from && l.to) return 'صفحة ' + ar(l.from) + ' – ' + ar(l.to) + ' من الملف';
  return '';
}
document.addEventListener('click', function (ev) {
  var b = ev.target && ev.target.closest ? ev.target.closest('[data-explain]') : null;
  if (!b) return;
  ev.preventDefault();
  if (S.busy) return;
  S.wantExplain = true;
  b.disabled = true;
  ask(b.getAttribute('data-explain'));
});
function bookUrl(bookId, fallback) {
  /* a source can come from a sibling book (the Arabic edition of the same subject).
     the link has to open THAT book, or the page number points into the wrong PDF. */
  if (!bookId) return fallback || '';
  var hit = (CAT || []).filter(function (x) { return x.id === bookId; })[0];
  return (hit && hit.u) || fallback || '';
}
function pageLabel(s) {
  /* three honest states: the number read off the page, a number derived from the book's
     own numbering (marked), and the page of the file when we know neither */
  if (s && s.printed) return 'ص ' + ar(s.printed) + (s.derived ? '*' : '');
  return 'صفحة ' + ar(s.page) + ' من الملف';
}
function pageTitle(s) {
  if (s && s.printed && s.derived) return 'رقم الصفحة مستنتج من ترقيم الكتاب، مش مقروء من الصفحة نفسها';
  if (s && s.printed) return 'الصفحة المطبوعة في الكتاب';
  return 'رقم الصفحة في ملف الكتاب';
}
function isRefusal(t) {
  const x = String(t || '');
  return /(مش موجود|مش متوفر|غير موجود|لا يوجد|لا تحتوي|لا يمكنني|مفيش معلومات|مش في الكتاب)/.test(x);
}
function quizHtml(m, mi) {
  const q = m.quiz, picks = m.picks || {};
  let done = 0, right = 0;
  const total = q.qs.length;
  const body = q.qs.map(function (item) {
    const chosen = picks[item.n];
    const correct = q.key[item.n];
    if (chosen) { done++; if (String(chosen) === String(correct)) right++; }
    const opts = item.opts.map(function (o) {
      let cls = 'qopt';
      if (chosen) {
        if (String(o.k) === String(correct)) cls += ' ok';
        else if (String(o.k) === String(chosen)) cls += ' bad';
      }
      return `<button class="${cls}" data-q="${mi}" data-n="${item.n}" data-k="${esc(o.k)}"${chosen ? ' disabled' : ''}>${esc(o.k)}) ${esc(o.t)}</button>`;
    }).join('');
    const wrongPick = chosen && String(chosen) !== String(correct);
    const explain = wrongPick ? `<button class="mini" data-explainq="${esc(item.q)}">اشرحها</button>` : '';
    const pg = q.key['p' + item.n];
    const pgLink = pg ? ` <a class="src qpage" href="${m.bookUrl || (S.book ? S.book.u : '')}#page=${pg}" target="_blank" rel="noopener">ص ${pg}</a>` : '';
    return `<div class="qq"><b>${item.n}. ${esc(item.q)}</b>${pgLink}<div class="qopts">${opts}</div>${explain}</div>`;
  }).join('');
  const score = done === total ? `<div class="qscore">نتيجتك: ${right} من ${total}${right === total ? ' 🎉' : ''}</div>${right === total ? '' : `<button class="mini" data-shareq="${mi}">📤 شارك نتيجتك</button>`}` : `<div class="qscore">جاوب ${done} من ${total}</div>`;
  return `<div class="quizbox">${body}${score}<button class="mini" data-quizagain="${mi}">🔄 اختبرني تاني</button><button class="mini" data-quiztext="${mi}">اعرض النص الأصلي</button></div>`;
}

function bindChatTools() {
  const d = $('#fsDown'), u = $('#fsUp'), c = $('#clearConv');
  if (d) d.onclick = function () { setFont(fontGet() - 0.1); };
  if (u) u.onclick = function () { setFont(fontGet() + 0.1); };
  if (c) c.onclick = function () { convSet(S.book.id, []); S.msgs = []; S.showAll = false; renderChat(); toast('اتعملت محادثة جديدة'); };
  const ow = $('#openWrong');
  if (ow) ow.onclick = function () {
    const list = wrongGet(S.book.id);
    app.insertAdjacentHTML('afterbegin', `<div class="pagesbox" id="wrongBox">
      <div class="phead"><b>أسئلة غلطت فيها (${list.length})</b><button class="mini" id="closeWrong">✕</button></div>
      ${list.slice(0, 12).map(function (x, i) {
        return `<div class="wrongitem"><b>${i + 1}. ${esc(x.q)}</b>
          <small>الصح: ${esc(x.ok || '—')}${x.mine ? ' · إجابتك: ' + esc(x.mine) : ''}</small>
          <button class="mini" data-askwrong="${esc(x.q)}">اشرحها</button></div>`;
      }).join('')}
      <button class="mini" id="clearWrong">امسح القائمة</button>
    </div>`);
    const cw = $('#closeWrong'); if (cw) cw.onclick = function () { const bx = $('#wrongBox'); if (bx) bx.remove(); };
    const cl = $('#clearWrong'); if (cl) cl.onclick = function () { lsSet('nx_wrong_' + S.book.id, []); const bx = $('#wrongBox'); if (bx) bx.remove(); renderChat(); toast('اتمسحت قائمة الأخطاء'); };
    app.querySelectorAll('[data-askwrong]').forEach(function (b2) {
      b2.onclick = function () { const bx = $('#wrongBox'); if (bx) bx.remove(); ask('اشرح لي: ' + b2.dataset.askwrong); };
    });
  };
  app.querySelectorAll('.modechip').forEach(function (c) { c.onclick = function () { setMode(c.dataset.mode); }; });
  const olb = $('#openLessons');
  if (olb) olb.onclick = function () { viewLessons(); };
  const onb = $('#openNote');
  if (onb) onb.onclick = function () {
    const existing = $('#noteBox');
    if (existing) { existing.remove(); return; }
    app.insertAdjacentHTML('afterbegin', `<div class="pagesbox" id="noteBox">
      <div class="phead"><b>ملاحظاتي على الكتاب</b><button class="mini" id="closeNote">✕</button></div>
      <textarea id="noteTa" class="note-ta" placeholder="اكتب هنا أي ملاحظة تحب ترجع لها بعدين…">${esc(notesGet(S.book.id))}</textarea>
      <button class="mini" id="saveNote">حفظ الملاحظة</button><button class="mini del" id="delNote">امسح الملاحظة</button>
    </div>`);
    const cn = $('#closeNote');
    if (cn) cn.onclick = function () { const bx = $('#noteBox'); if (bx) bx.remove(); };
    const dn = $('#delNote');
    if (dn) dn.onclick = function () {
      notesSet(S.book.id, '');
      const ta = $('#noteTa'); if (ta) ta.value = '';
      toast('الملاحظة اتمسحت');
    };
    const sn = $('#saveNote');
    if (sn) sn.onclick = function () {
      const ta = $('#noteTa');
      notesSet(S.book.id, ta ? ta.value : '');
      toast('الملاحظة اتحفظت');
    };
  };
  const sbk = $('#shareBook');
  if (sbk) sbk.onclick = function () { shareText('NEXORA — ' + (S.book ? S.book.s : '') + '\n' + bookLinkFor(S.book ? S.book.id : '')); };
  const op = $('#openPages');
  if (op) op.onclick = function () {
    const list = pagesGet(S.book.id);
    app.insertAdjacentHTML('afterbegin', `<div class="pagesbox" id="pagesBox">
      <div class="phead"><b>صفحات مهمة في الكتاب</b><button class="mini" id="closePages">✕</button></div>
      ${list.map(function (x) {
        return `<a class="src" href="${S.book.u}#page=${x.p}" target="_blank" rel="noopener">ص ${x.p}${x.q ? ' — ' + esc(String(x.q).slice(0, 40)) : ''}</a><button class="mini" data-askpage="${x.p}">اشرح</button>`;
      }).join('')}
    </div>`);
    const cb = $('#closePages');
    if (cb) cb.onclick = function () { const bx = $('#pagesBox'); if (bx) bx.remove(); };
    app.querySelectorAll('[data-askpage]').forEach(function (b2) {
      b2.onclick = function () {
        const pn = b2.dataset.askpage;
        const bx = $('#pagesBox'); if (bx) bx.remove();
        S.page = Number(pn) || null;
        ask('اشرح لي صفحة ' + pn + ' من الكتاب بالنقاط المهمة');
      };
    });
  };
  const sc = $('#shareConv');
  if (sc) sc.onclick = function () {
    const head = (S.book ? 'NEXORA — ' + S.book.s + '\n\n' : '');
    const body = S.msgs.map(function (m) { return (m.role === 'user' ? '❓ ' : '• ') + String(m.content || '').trim(); }).join('\n');
    shareText(head + body);
  };
}

function renderChat() {
  const b = S.book;
  if (!b) { viewStages(); return; }
  const sameCount = (renderChat._n === S.msgs.length);
  const keepY = sameCount ? (window.scrollY || window.pageYOffset || 0) : 0;
  const tools = `<div class="chat-tools"><button class="mini" id="fsDown" aria-label="تصغير الخط">A−</button><button class="mini" id="fsUp" aria-label="تكبير الخط">A+</button><span class="grow"></span><div class="modeseg">${[['chat','شرح'],['summary','تلخيص'],['quiz','اختبار']].map(function (m) { return `<button class="modechip${S.mode === m[0] ? ' on' : ''}" data-mode="${m[0]}">${m[1]}</button>`; }).join('')}</div><button class="mini" id="openLessons">الدروس</button><button class="mini" id="shareBook">🔗 لينك الكتاب</button><button class="mini" id="openNote">📝 ملاحظاتي</button>${wrongGet(b.id).length ? `<button class="mini" id="openWrong">❌ أخطائي ${ar(wrongGet(b.id).length)}</button>` : ''}${pagesGet(b.id).length ? '<button class="mini" id="openPages">📑 الصفحات</button>' : ''}${S.msgs.length ? '<button class="mini" id="shareConv">📤 شارك</button><button class="mini" id="clearConv">🗑 جديدة</button>' : ''}</div>`;
  if (!S.msgs.length) {
    const starterList = S.mode === 'chat'
      ? ['اشرحلي أول درس في الكتاب', 'إيه أهم التعريفات في الكتاب؟', 'اعملي ملخص سريع لأهم نقط']
      : S.mode === 'summary'
        ? ['الدرس الأول', 'الفصل الأول', 'الوحدة الأولى']
        : ['الدرس الأول', 'الفصل الأول', 'الوحدة الأولى'];
    const levels = S.mode === 'quiz' ? ['سهل', 'متوسط', 'صعب'] : S.mode === 'summary' ? ['مختصر', 'متوسط', 'مفصل'] : [];
    const levelRow = levels.length
      ? `<div class="chips" id="levelChips">${levels.map(function (lv) {
          return `<button class="chip${S.level === lv ? ' on' : ''}" data-level="${esc(lv)}">${esc(lv)}</button>`;
        }).join('')}</div>`
      : '';
    const starters = `<div class="starters">${starterList.map(function (t) {
      return `<button class="starter" data-starter="${esc(t)}">${esc(t)}</button>`;
    }).join('')}</div>${levelRow}`;
    const intro = S.mode === 'chat'
      ? `<span class="big">💬</span>اسألني في أي حاجة في <b>${esc(b.s)}</b>.<br>هجاوب من كتاب الوزارة وأقولك الصفحة.${starters}`
      : S.mode === 'summary'
        ? `<span class="big">📝</span>اكتب اسم الدرس (أو سيبها فاضية) وأنا ألخّصه لك من الكتاب.${starters}`
        : `<span class="big">🎯</span>اكتب اسم الدرس وأنا أعملك 5 أسئلة من المحتوى الرسمي.${starters}`;
    app.innerHTML = tools + `<div class="chat-wrap"><div class="empty-wrap"><div class="empty">${intro}</div>
      <div class="empty" style="padding-top:0"><a class="src" href="${b.u}" target="_blank" rel="noopener">📖 افتح الكتاب الرسمي (${ar(b.p || '')} صفحة)</a></div>
      <div class="trust">✅ الإجابات من كتاب الوزارة الرسمي — ومعاها رقم الصفحة</div></div></div>`;
    bindChatTools();
    arabize(app);
    renderChat._n = S.msgs.length;
  const so = $('#showOlder');
  if (so) so.onclick = function () { S.showAll = true; renderChat(); };
    app.querySelectorAll('[data-starter]').forEach(function (el) {
      el.onclick = function () { ask(el.dataset.starter); };
    });
    app.querySelectorAll('[data-level]').forEach(function (el) {
      el.onclick = function () {
        S.level = (S.level === el.dataset.level) ? null : el.dataset.level;
        app.querySelectorAll('[data-level]').forEach(function (c) { c.classList.toggle('on', c.dataset.level === S.level); });
      };
    });
    return;
  }
  const CAP = 24;
  const hiddenN = S.showAll ? 0 : Math.max(0, S.msgs.length - CAP);
  const shown = hiddenN ? S.msgs.slice(hiddenN) : S.msgs;
  const off = hiddenN;
  const older = hiddenN ? `<button class="mini" id="showOlder">اعرض ${hiddenN} رسالة أقدم</button>` : '';
  app.innerHTML = tools + `<div class="chat-wrap" role="log" aria-live="polite">${older}${shown.map(m => {
    if (m.role === 'user') return `<div class="msg me">${esc(m.content)}</div>`;
    const explainBtn = (m.canExplain && !m.explained)
      ? `<button class="mini explain" data-explain="${esc(m.content || '')}">اشرحلي</button>` : '';
    const src = isRefusal(m.content || '') ? '' : (m.sources || []).map(s => s.derived
      ? `<button type="button" class="src srcq" data-note="${esc(pageTitle(s))}" data-page="${s.page}">${pageLabel(s)}</button>`
      : `<a class="src" href="${bookUrl(s.book, b.u)}#page=${s.page}" target="_blank" rel="noopener">${pageLabel(s)}</a>`).join('');
    const mi = off + shown.indexOf(m);
    if (m.quiz && !m.showText) {
      return `<div class="msg bot">${quizHtml(m, mi)}${(m.sources || []).length ? `<div class="sources">${src}</div>` : ''}</div>`;
    }
    const chip = (m.simplified ? '<span class="cached-note">🔎 اتلاقت بعد تبسيط السؤال</span>' : '') + (m.cached ? '<span class="cached-note">⚡ إجابة محفوظة</span>' : '') + (m.ungrounded ? '<span class="cached-note warn">⚠️ الإجابة مش من الكتاب</span>' : '');
    const retry = m.err ? `<button class="mini retry" data-retry="${mi}">🔄 جرّب تاني</button>` : '';
    const acts = m.err ? retry : `${explainBtn}<button class="mini save" data-save="${mi}">⭐ حفظ</button><button class="mini" data-copy="${mi}">⧉ نسخ</button><button class="mini" data-share="${mi}">📤 مشاركة</button>`;
    const refresh = m.cached ? `<button class="mini" data-refresh="${mi}">🔄 تحديث</button>` : '';
    const cont = (!m.err && !m.cached && m.content && m.content.length > 60) ? `<button class="mini" data-cont="${mi}">➕ كمّل الشرح</button><button class="mini" data-simple="${mi}">🔁 أبسط</button>` : '';
    const prevQ = (S.msgs.slice(0, mi).reverse().find(function (x) { return x.role === 'user'; }) || {}).content || '';
    const sibs = isRefusal(m.content) ? CAT.filter(function (x) { return x.s === b.s && x.g !== b.g && x.ix; }).slice(0, 4) : [];
    const near = (!m.err && isRefusal(m.content))
      ? `<div class="nearby"><b>${(m.sources || []).length ? 'أقرب صفحات ممكن تفيدك:' : 'الموضوع ده مش في الكتاب.'}</b><div class="chips">${(m.sources || []).slice(0, 3).map(function (x) {
          return x.derived
            ? `<button type="button" class="src srcq" data-note="${esc(pageTitle(x))}" data-page="${x.page}">${pageLabel(x)}</button>`
            : `<a class="src" href="${bookUrl(x.book, b.u)}#page=${x.page}" target="_blank" rel="noopener">${pageLabel(x)}</a>`;
        }).join('')}</div>${prevQ ? `<button class="mini" data-otherbook="${esc(prevQ.slice(0, 60))}">🔎 دوّر في كتاب تاني</button>` : ''}${sibs.length ? `<div class="sibs"><small>نفس المادة في صفوف تانية:</small><div class="chips">${sibs.slice(0, 3).map(function (sb) {
          return `<button class="mini" data-openbook="${sb.id}">${esc(shortGrade(sb.g) || sb.g)}</button>`;
        }).join('')}</div></div>` : ''}</div>`
      : '';
    return `<div class="msg bot">${linkPages(fmt(m.content), b.u)}${src ? `<div class="sources">${src}</div>` : ''}${near}${chip}${acts}${cont}${refresh}</div>`;
  }).join('')}</div>`;
  bindChatTools();
  const so = $('#showOlder');
  if (so) so.onclick = function () { S.showAll = true; renderChat(); };
  app.querySelectorAll('[data-save]').forEach(function (el) {
    el.onclick = function () {
      const i = Number(el.dataset.save), m = S.msgs[i];
      const prev = S.msgs.slice(0, i).reverse().find(function (x) { return x.role === 'user'; }) || {};
      savedAdd({ ts: Date.now(), b: S.book.id, bn: S.book.s, q: prev.content || '', a: m.content, pages: (m.sources || []).map(function (x) { return x.page; }) });
      el.innerHTML = ic('check') + ' اتحفظت'; el.disabled = true; toast('الإجابة اتحفظت في محفوظاتي');
    };
  });
  app.querySelectorAll('[data-copy]').forEach(function (el) {
    el.onclick = function () { copyText(S.msgs[Number(el.dataset.copy)].content); };
  });
  app.querySelectorAll('[data-share]').forEach(function (el) {
    el.onclick = function () { shareText(S.msgs[Number(el.dataset.share)].content); };
  });
  S.msgs.forEach(function (mm) {
    if (!mm || !mm.quiz) return;
    const qz = mm.quiz, pk = mm.picks || {};
    const total = qz.qs.length, answered = Object.keys(pk).length;
    if (!total || answered < total) return;
    let right = 0;
    qz.qs.forEach(function (it) { if (String(pk[it.n]) === String(qz.key[it.n])) right++; });
    const key = 'nx_qbest_' + (S.book && S.book.id);
    const prev = lsGet(key, null);
    if (!prev || (right / total) >= (prev.r / prev.t)) lsSet(key, { r: right, t: total, ts: Date.now() });
  });
  app.querySelectorAll('[data-q]').forEach(function (el) {
    el.onclick = function () {
      const i = Number(el.dataset.q), m = S.msgs[i];
      if (!m || !m.quiz) return;
      m.picks = m.picks || {};
      m.picks[Number(el.dataset.n)] = el.dataset.k;
      const item = (m.quiz.qs || []).filter(function (it) { return it.n === Number(el.dataset.n); })[0];
      if (item && String(el.dataset.k) !== String(m.quiz.key[item.n])) {
        const ok = (item.opts || []).filter(function (o) { return String(o.k) === String(m.quiz.key[item.n]); })[0] || {};
        wrongAdd(S.book.id, { q: item.q, ok: ok.t || '', mine: ((item.opts || []).filter(function (o) { return String(o.k) === String(el.dataset.k); })[0] || {}).t || '', ts: Date.now() });
      }
      convSet(S.book.id, S.msgs);
      renderChat();
    };
  });
  app.querySelectorAll('[data-quizagain]').forEach(function (el) {
    el.onclick = function () {
      const i = Number(el.dataset.quizagain), m = S.msgs[i];
      const topic = (S.msgs.slice(0, i).reverse().find(function (x) { return x.role === 'user'; }) || {}).content || '';
      S.mode = 'quiz';
      document.querySelectorAll('.modechip').forEach(function (x) { x.classList.toggle('on', x.dataset.mode === 'quiz'); });
      ask(topic);
    };
  });
  app.querySelectorAll('[data-explainq]').forEach(function (el) {
    el.onclick = function () {
      S.mode = 'chat';
      document.querySelectorAll('.modechip').forEach(function (x) { x.classList.toggle('on', x.dataset.mode === 'chat'); });
      ask('اشرح لي بالتفصيل: ' + el.dataset.explainq);
    };
  });
  app.querySelectorAll('[data-shareq]').forEach(function (el) {
    el.onclick = function () {
      const i = Number(el.dataset.shareq), m = S.msgs[i];
      const qz = m && m.quiz; if (!qz) return;
      const pk = m.picks || {}; let right = 0;
      qz.qs.forEach(function (it) { if (String(pk[it.n]) === String(qz.key[it.n])) right++; });
      shareText('اختبرت نفسي في ' + (S.book ? S.book.s : '') + ' على NEXORA وجبت ' + right + ' من ' + qz.qs.length + ' 🎯');
    };
  });
  app.querySelectorAll('[data-quiztext]').forEach(function (el) {
    el.onclick = function () {
      const i = Number(el.dataset.quiztext), m = S.msgs[i];
      if (!m) return;
      m.showText = true;
      renderChat();
    };
  });
  app.querySelectorAll('[data-openbook]').forEach(function (el) {
    el.onclick = function () {
      const bk = CAT.find(function (x) { return x.id === el.dataset.openbook; });
      if (!bk) return;
      S.book = bk; S.grade = bk.g;
      S.stage = (STAGES.find(function (st) { return st.grades.indexOf(bk.g) >= 0; }) || {}).id || S.stage;
      save(); viewBook();
    };
  });
  app.querySelectorAll('[data-otherbook]').forEach(function (el) {
    el.onclick = function () {
      const topic = el.dataset.otherbook || '';
      viewSearch();
      const inp2 = $('#sq');
      if (inp2) { inp2.value = topic; inp2.dispatchEvent(new Event('input')); }
    };
  });
  app.querySelectorAll('[data-simple]').forEach(function (el) {
    el.onclick = function () { ask('اشرح نفس الكلام بأسلوب أبسط وأسهل لطالب إعدادي، من غير ما تخرج عن الكتاب'); };
  });
  app.querySelectorAll('[data-cont]').forEach(function (el) {
    el.onclick = function () { ask('كمّل الشرح بتفصيل أكتر مع أمثلة من الكتاب'); };
  });
  app.querySelectorAll('[data-refresh]').forEach(function (el) {
    el.onclick = function () {
      const i = Number(el.dataset.refresh);
      const q = (S.msgs.slice(0, i).reverse().find(function (x) { return x.role === 'user'; }) || {}).content || '';
      const all = lsGet('nx_ans', {});
      delete all[ansKey(S.book.id, 'chat', q)];
      lsSet('nx_ans', all);
      S.msgs = S.msgs.slice(0, i);
      convSet(S.book.id, S.msgs);
      renderChat();
      ask(q);
    };
  });
  app.querySelectorAll('[data-retry]').forEach(function (el) {
    el.onclick = function () {
      const i = Number(el.dataset.retry);
      const prev = S.msgs.slice(0, i).reverse().find(function (x) { return x.role === 'user'; }) || {};
      S.msgs = S.msgs.slice(0, i);
      convSet(S.book.id, S.msgs);
      renderChat();
      ask(prev.content || '');
    };
  });
  renderChat._n = S.msgs.length;
  arabize(app);
  if (sameCount) window.scrollTo({ top: keepY, behavior: 'auto' });
  else window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

async function ask(text) {
  const b = S.book, mode = S.mode;
  const q = (text || '').trim();
  if (mode === 'chat' && !q) return;
  let outQ = q;
  if (q && S.level && (mode === 'quiz' || mode === 'summary')) outQ = q + ' — ' + (mode === 'quiz' ? 'أسئلة ' : 'تلخيص ') + S.level;
  S.msgs.push({ role: 'user', content: outQ || (mode === 'summary' ? 'لخّص الدرس' : 'اختبار') });
  convSet(b.id, S.msgs);
  if (q) { recentNote(b.id, q); if (mode === 'chat') searchesAdd(q); }
  renderChat();
  const cached = mode === 'chat' ? ansGet(b.id, mode, outQ) : null;
  if (cached) {
    S.msgs.push({ role: 'assistant', content: cached.a, sources: cached.s || [], cached: true });
    convSet(b.id, S.msgs);
    renderChat();
    return;
  }
  app.insertAdjacentHTML('beforeend', '<div class="typing" id="typingBox"><i></i><i></i><i></i></div>');
  $('#sendBtn').dataset.busy = '1'; syncSend();
  const slowT = setTimeout(function () {
    const tb = $('#typingBox');
    if (tb) tb.insertAdjacentHTML('afterend', '<div class="slowhint" id="slowHint">لسه بيفكر… الكتب كبيرة فالسؤال بياخد لحظة</div>');
  }, 7000);
  try {
    const r = await fetch(CHAT_API + '/v1/chat', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        bookId: b.id, q: outQ, topic: outQ, mode: mode,
        page: (S.page || null),
        explain: !!S.wantExplain,
        history: S.msgs.slice(mode === 'chat' ? -4 : -2).map(m => ({ role: m.role, content: m.content }))
      })
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error.message || 'error');
    let ans = j.answer, srcList = j.sources || [];
    const askedExplain = !!S.wantExplain; S.wantExplain = false;
    if (mode === 'chat' && isRefusal(ans)) {
      const sq = simplifyQ(q);
      if (sq) {
        try {
          const r2 = await fetch(CHAT_API + '/v1/chat', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ bookId: b.id, q: sq, topic: sq, mode: 'chat', history: [] })
          });
          const j2 = await r2.json();
          if (j2 && j2.answer && !j2.error && !isRefusal(j2.answer)) {
            ans = j2.answer; srcList = j2.sources || [];
            j.indexed = j2.indexed;
            j.simplified = true;
          }
        } catch (e2) {}
      }
    }
    const srcs = trimSources(ans, srcList);
    const msg = { role: 'assistant', content: ans, sources: srcs };
    /* the passage is the answer; prose is one tap away, and only that tap spends a model call */
    if (mode === 'chat' && !askedExplain && j.canExplain !== false && !j.refused) msg.canExplain = true;
    if (j.simplified) msg.simplified = true;
    if (mode === 'quiz') { const qp = parseQuiz(ans); if (qp) { msg.quiz = qp; msg.bookUrl = b.u; } }
    if (j.indexed === false) msg.ungrounded = true;
    S.msgs.push(msg);
    convSet(b.id, S.msgs);
    if (mode === 'chat' && ans && j.indexed !== false) ansSet(b.id, mode, outQ, { answer: ans, sources: srcs });
    if (j.indexed !== false) pagesAdd(b.id, (srcs || []).map(function (x) { return x.page; }), q);
    progBump(mode === 'quiz' ? 'quiz' : 'q', b.id);
    if (j.indexed === false) toast('الكتاب ده لسه بيتفهرس — الإجابة مش من الكتاب');
  } catch (e) {
    const off = (typeof navigator !== 'undefined' && navigator.onLine === false);
    S.msgs.push({ role: 'assistant', content: off ? 'مفيش اتصال بالنت دلوقتي. الإجابة والتلخيص محتاجين نت — جرّب تاني لما يرجع.' : 'حصلت مشكلة في الاتصال. جرّب تاني بعد لحظة.', err: true });
    convSet(b.id, S.msgs);
  }
  clearTimeout(slowT);
  delete $('#sendBtn').dataset.busy; syncSend();
  renderChat();
}


/* ---------- local storage: progress / favourites / saved answers ---------- */
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function lsSet(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch (e) {
    if (!lsSet._warned) { lsSet._warned = true; try { toast('مساحة التخزين اتملّت — امسح محادثة قديمة'); } catch (e2) {} }
  }
}
function convPrune(keepId) {
  try {
    const ids = Object.keys(localStorage).filter(function (k) { return k.indexOf('nx_conv_') === 0; });
    if (ids.length <= 25) return;
    const meta = ids.map(function (k) {
      let ts = 0;
      try { const a = JSON.parse(localStorage.getItem(k) || '[]'); const last = a[a.length - 1]; ts = (last && last.ts) || 0; } catch (e) {}
      return { k: k, ts: ts };
    }).sort(function (a, b) { return a.ts - b.ts; });
    const drop = ids.length - 25;
    meta.slice(0, drop).forEach(function (m) { if (m.k !== 'nx_conv_' + keepId) { try { localStorage.removeItem(m.k); } catch (e) {} } });
  } catch (e) {}
}
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function progGet() { return lsGet('nx_prog', { days: {}, books: {}, q: 0, quiz: 0 }); }
function progBump(kind, bookId) {
  const p = progGet(), d = todayKey();
  p.days[d] = (p.days[d] || 0) + 1;
  if (bookId) { const b = p.books[bookId] || { q: 0, quiz: 0 }; b[kind] = (b[kind] || 0) + 1; b.last = Date.now(); p.books[bookId] = b; }
  p[kind] = (p[kind] || 0) + 1;
  lsSet('nx_prog', p);
}
function streakDays() {
  const p = progGet(); let n = 0; const d = new Date();
  for (;;) {
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (p.days[k]) { n++; d.setDate(d.getDate() - 1); } else break;
  }
  return n;
}
function favGet() { return lsGet('nx_favs', []); }
function favHas(id) { return favGet().indexOf(id) >= 0; }
function favToggle(id) { const f = favGet(); const i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.unshift(id); lsSet('nx_favs', f); return i < 0; }
function savedGet() { return lsGet('nx_saved', []); }
function savedAdd(o) { const a = savedGet(); a.unshift(o); lsSet('nx_saved', a.slice(0, 60)); }
function savedDel(ts) { lsSet('nx_saved', savedGet().filter(function (x) { return x.ts !== ts; })); }
/* ---------- v1.2: conversations, recents, theme, font size, offline ---------- */
function convGet(id) { const a = lsGet('nx_conv_' + id, []); return Array.isArray(a) ? a : []; }
function convSet(id, msgs) { if (!id) return; lsSet('nx_conv_' + id, (msgs || []).slice(-40)); convPrune(id); }
function recentGet() { const a = lsGet('nx_recent', []); return Array.isArray(a) ? a : []; }
function recentTouch(id, note) {
  const prev = recentGet().filter(function (x) { return x && x.id === id; })[0] || {};
  const r = recentGet().filter(function (x) { return x && x.id !== id; });
  r.unshift({ id: id, ts: Date.now(), note: note || prev.note || '' });
  lsSet('nx_recent', r.slice(0, 6));
}
function recentNote(id, note) {
  const r = recentGet();
  const hit = r.filter(function (x) { return x && x.id === id; })[0];
  if (!hit) return;
  hit.note = String(note || '').slice(0, 70);
  lsSet('nx_recent', r);
}
function themeGet() { return lsGet('nx_theme', 'dark') === 'light' ? 'light' : 'dark'; }
function applyTheme() {
  const t = themeGet();
  document.documentElement.setAttribute('data-theme', t);
  const b = $('#themeBtn'); if (b) b.innerHTML = ic(t === 'light' ? 'sun' : 'moon');
}
function themeToggle() { lsSet('nx_theme', themeGet() === 'light' ? 'dark' : 'light'); applyTheme(); }
function fontGet() { const v = Number(lsGet('nx_fs', 1)); return (v >= 0.85 && v <= 1.6) ? v : 1; }
function setFont(v) {
  v = Math.min(1.6, Math.max(0.85, Math.round(v * 10) / 10));
  lsSet('nx_fs', v);
  document.documentElement.style.setProperty('--fs', v);
}
function goalGet() { const v = Number(lsGet('nx_goal', 5)); return (v >= 1 && v <= 50) ? Math.round(v) : 5; }
function goalSet(v) { lsSet('nx_goal', Math.min(50, Math.max(1, Math.round(v)))); }
function todayCount() { const p = progGet(); return p.days[todayKey()] || 0; }
/* ---------- interactive quiz: parse the model's MCQ text ---------- */
const AR_DIGITS = '0123456789';
function toNum(t) {
  const s = String(t || '').trim();
  if (/^[0-9]+$/.test(s)) return Number(s);
  let out = '';
  for (let i = 0; i < s.length; i++) { const k = AR_DIGITS.indexOf(s[i]); out += k >= 0 ? String(k) : s[i]; }
  return /^[0-9]+$/.test(out) ? Number(out) : NaN;
}
function parseQuiz(text) {
  const lines = String(text || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
  const qs = [], key = {};
  let inKey = false, cur = null;
  const qRe = /^[\u0660-\u0669\d]{1,2}\s*[-.)\u060C]\s*(.+)$/;
  const optRe = /^([\u0623\u0625\u0622\u0627\u0628\u062C\u062F\u0647\u0648\u0632\u062D\u0637\u064Aabcdefgh])\s*[-.)]\s*(.+)$/i;
  const keyRe = /^[\u0660-\u0669\d]{1,2}\s*[-.)\u060C]?\s*([\u0623-\u064Aabcdefgh])\s*(?:[).\u060C-]|$)/i;
  lines.forEach(function (l) {
    if (/^[#*\s-]*(الإجابات|الاجابات|answers)/i.test(l)) { inKey = true; cur = null; return; }
    if (inKey) {
      const m = l.match(keyRe);
      if (m) {
        const n = toNum(l.split(/[-.)\u060C\s]/)[0]);
        if (n) {
          key[n] = m[1];
          const pm = l.match(/(?:صفحة|ص)\s*([0-9\u0660-\u0669]{1,3})/);
          if (pm) key['p' + n] = toNum(pm[1]);
        }
      }
      return;
    }
    const qm = l.match(qRe);
    const om = l.match(optRe);
    if (qm && !om) {
      cur = { n: qs.length + 1, q: qm[1].replace(/\*\*/g, '').trim(), opts: [] };
      qs.push(cur);
      return;
    }
    if (om && cur) { cur.opts.push({ k: om[1], t: om[2].replace(/\*\*/g, '').trim() }); return; }
    if (cur && !qm) { if (cur.opts.length) cur.opts[cur.opts.length - 1].t += ' ' + l; else cur.q += ' ' + l; }
  });
  const good = qs.filter(function (x) { return x.opts.length >= 2 && key[x.n]; });
  return good.length >= 2 ? { qs: good, key: key } : null;
}
function wrongGetAll() {
  const out = [];
  try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('nx_wrong_') === 0) { const a = lsGet(k, []); if (Array.isArray(a)) out.push.apply(out, a); } }); } catch (e) {}
  return out;
}
function wrongGet(bookId) { const a = lsGet('nx_wrong_' + bookId, []); return Array.isArray(a) ? a : []; }
function wrongAdd(bookId, item) {
  const list = wrongGet(bookId).filter(function (x) { return x.q !== item.q; });
  list.unshift(item);
  lsSet('nx_wrong_' + bookId, list.slice(0, 60));
}
function quizKey(bookId) { return 'nx_quiz_' + bookId; }
function quizState(bookId) { return lsGet(quizKey(bookId), {}); }
function quizSet(bookId, st) { lsSet(quizKey(bookId), st); }
function citedPages(answer) {
  const out = [], seen = {};
  const re = /ص\s*([0-90-9]{1,3})/g;
  let m;
  const t = String(answer || '');
  while ((m = re.exec(t))) {
    const n = Number(String(m[1]).replace(/[0-9]/g, function (d) { return String('0123456789'.indexOf(d)); }));
    if (n && !seen[n]) { seen[n] = 1; out.push(n); }
  }
  return out;
}
function trimSources(answer, sources) {
  const list = sources || [];
  const cited = citedPages(answer);
  if (!cited.length) return list.slice(0, 3);
  const byPage = {};
  list.forEach(function (x) { byPage[x.page] = x; });
  const out = cited.map(function (p) { return byPage[p] || { page: p, snippet: '' }; });
  return out.slice(0, 6);
}
function ansKey(bookId, mode, q) { return APP_VER + '|' + ENGINE + '|' + bookId + '|' + mode + '|' + snorm(q); }
function ansPurgeOld() {
  try {
    const tag = APP_VER + '|' + ENGINE;
    if (localStorage.getItem('nx_ans_tag') !== tag) {
      localStorage.removeItem('nx_ans');
      localStorage.setItem('nx_ans_tag', tag);
    }
  } catch (e) {}
}
function ansGet(bookId, mode, q) {
  ansPurgeOld();
  const all = lsGet('nx_ans', {});
  const v = all[ansKey(bookId, mode, q)];
  if (!v || !v.a) return null;
  if (Date.now() - (v.ts || 0) > 1000 * 60 * 60 * 24 * 30) return null;
  return v;
}
function notesGet(id) { return String(lsGet('nx_note_' + id, '') || ''); }
function notesAll() {
  try {
    return Object.keys(localStorage)
      .filter(function (k) { return k.indexOf('nx_note_') === 0; })
      .map(function (k) { return { id: k.slice(8), t: notesGet(k.slice(8)) }; })
      .filter(function (x) { return x.t && x.t.trim(); });
  } catch (e) { return []; }
}
function notesSet(id, t) { lsSet('nx_note_' + id, String(t || '').slice(0, 4000)); }
function pagesGet(bookId) { const a = lsGet('nx_pages_' + bookId, []); return Array.isArray(a) ? a : []; }
function pagesAdd(bookId, pages, q) {
  if (!bookId || !pages || !pages.length) return;
  const list = pagesGet(bookId);
  pages.forEach(function (p) {
    const n = Number(p && p.page ? p.page : p);
    if (!n) return;
    const hit = list.filter(function (x) { return x.p === n; })[0];
    if (hit) { hit.n = (hit.n || 1) + 1; hit.q = String(q || hit.q || '').slice(0, 60); hit.ts = Date.now(); }
    else list.push({ p: n, n: 1, q: String(q || '').slice(0, 60), ts: Date.now() });
  });
  list.sort(function (a, b) { return (b.n || 1) - (a.n || 1); });
  lsSet('nx_pages_' + bookId, list.slice(0, 40));
}
function ansSet(bookId, mode, q, o) {
  const all = lsGet('nx_ans', {});
  all[ansKey(bookId, mode, q)] = { ts: Date.now(), a: o.answer, s: o.sources || [] };
  const keys = Object.keys(all);
  if (keys.length > 120) {
    keys.sort(function (a, b) { return (all[a].ts || 0) - (all[b].ts || 0); });
    keys.slice(0, keys.length - 120).forEach(function (k) { delete all[k]; });
  }
  lsSet('nx_ans', all);
}
function shareText(t) {
  const txt = String(t || '');
  if (navigator.share) { navigator.share({ text: txt }).catch(function () {}); return; }
  copyText(txt);
}
function netState() {
  const on = (typeof navigator === 'undefined') || navigator.onLine !== false;
  const bar = $('#offbar'); if (bar) bar.classList.toggle('hidden', on);
  syncSend();
  return on;
}
/* the send button is only live when there is something to send and the net is up */
function syncSend() {
  const b = $('#sendBtn'), q = $('#q');
  if (!b) return;
  const on = (typeof navigator === 'undefined') || navigator.onLine !== false;
  const txt = q ? String(q.value || '').trim() : '';
  b.disabled = !on || !txt || b.dataset.busy === '1';
  b.classList.toggle('off', b.disabled);
}
function copyText(t) {
  const done = function () { toast('الإجابة اتنسخت'); };
  const fallback = function () {
    try {
      const ta = document.createElement('textarea');
      ta.value = String(t || '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (ok) done(); else toast('مش قادر أنسخ — حدد النص بإيدك');
    } catch (e) { toast('مش قادر أنسخ — حدد النص بإيدك'); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(String(t || '')).then(done, fallback);
  else fallback();
}

function searchesGet() { const a = lsGet('nx_searches', []); return Array.isArray(a) ? a : []; }
function searchesAdd(q) {
  const t = String(q || '').trim();
  if (t.length < 3) return;
  const a = searchesGet().filter(function (x) { return x !== t; });
  a.unshift(t);
  lsSet('nx_searches', a.slice(0, 8));
}
function snorm(t) { return String(t || '').toLowerCase().replace(/[أإآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـ]/g, '').trim(); }

function cardsFromWrongs() {
  const out = [];
  try {
    Object.keys(localStorage).filter(function (k) { return k.indexOf('nx_wrong_') === 0; }).forEach(function (k) {
      const id = k.slice(9);
      const bk = CAT.find(function (b) { return b.id === id; }) || { s: id };
      (JSON.parse(localStorage.getItem(k) || '[]') || []).forEach(function (x) {
        out.push({ q: x.q, a: x.ok || '', src: bk.s });
      });
    });
  } catch (e) {}
  return out;
}
function cardsFromSaved() {
  return savedGet().map(function (x) { return { q: x.q || 'إجابة محفوظة', a: String(x.a || '').slice(0, 600), src: x.bn || '' }; });
}
function viewCards(kind) {
  const list = kind === 'saved' ? cardsFromSaved() : cardsFromWrongs();
  if (!list.length) { toast(kind === 'saved' ? 'مفيش إجابات محفوظة' : 'مفيش أخطاء محفوظة'); return; }
  S.view = 'cards';
  setTop(true, null); chrome(false);
  $('#brandSub').textContent = 'بطاقات مراجعة';
  let i = 0, shown = false;
  const draw = function () {
    const c = list[i] || {};
    app.innerHTML = `
      <div class="section-title"><h2>بطاقة ${i + 1} من ${list.length}</h2><span>${esc(c.src || '')}</span></div>
      <div class="card" id="flipCard">
        <b>${esc(c.q || '')}</b>
        <div class="cardA ${shown ? '' : 'hidden'}">${fmt(c.a || '')}</div>
        ${shown ? '' : '<small>دوس على البطاقة تشوف الإجابة</small>'}
      </div>
      <div class="chips" style="margin-top:12px">
        <button class="chip" id="prevCard">‹ اللي قبلها</button>
        <button class="chip" id="nextCard">اللي بعدها ›</button>
      </div>`;
    $('#flipCard').onclick = function () { shown = !shown; draw(); };
    $('#prevCard').onclick = function () { i = (i - 1 + list.length) % list.length; shown = false; draw(); };
    $('#nextCard').onclick = function () { i = (i + 1) % list.length; shown = false; draw(); };
  };
  draw();
}

function viewHelp() {
  S.view = 'help';
  setTop(true, null); chrome(false);
  $('#brandSub').textContent = 'مساعدة';
  app.innerHTML = `
    <div class="section-title"><h2>إزاي تستخدم NEXORA</h2></div>
    <div class="list">
      <div class="row"><div class="thumb">💬</div><div class="meta"><b>اسأل في أي حاجة</b><small>الإجابة من كتاب الوزارة نفسه، وكل معلومة جنبها رقم الصفحة.</small></div></div>
      <div class="row"><div class="thumb">📝</div><div class="meta"><b>تلخيص</b><small>اكتب اسم الدرس (أو سيبها فاضية) واختار مختصر أو مفصل.</small></div></div>
      <div class="row"><div class="thumb">🎯</div><div class="meta"><b>اختبار</b><small>5 أسئلة اختيار من متعدد، تدوس على الإجابة وتعرف نتيجتك، وكل غلطة بتتسجل في «أخطائي».</small></div></div>
      <div class="row"><div class="thumb">⭐</div><div class="meta"><b>احفظ وذاكر</b><small>احفظ أي إجابة، اكتب ملاحظاتك، وراجع الكل من «محفوظاتي» و«تقدمي».</small></div></div>
    </div>
    <div class="section-title"><h2>إيه اللي شغال من غير نت؟</h2></div>
    <div class="list">
      <div class="row"><div class="thumb">✅</div><div class="meta"><b>شغال أوفلاين</b><small>فتح التطبيق، التنقل بين المراحل والصفوف والمواد، قائمة الكتب، المحفوظات، الملاحظات، تقدمي، والإجابات اللي سألتها قبل كده.</small></div></div>
      <div class="row"><div class="thumb">🌐</div><div class="meta"><b>محتاج نت</b><small>أي سؤال جديد، التلخيص، الاختبار، وفتح ملف الكتاب الرسمي.</small></div></div>
    </div>`;
}

/* ---------- search view ---------- */
function viewSearch() {
  S.view = 'search';
  setTop(true, null); chrome(false);
  $('#brandSub').textContent = 'ابحث في الكتب';
  app.innerHTML = `
    <div class="section-title"><h2>ابحث عن كتاب أو مادة</h2></div>
    <div class="searchbox"><input id="sq" type="text" placeholder="اكتب اسم المادة… مثال: فيزياء، رياضيات، أحياء" autocomplete="off"><span>🔍</span></div>
    <div class="chips" id="stageFilter" style="margin-bottom:10px">
      <button class="chip on" data-sf="all">كل المراحل</button>
      ${STAGES.map(function (st) { return `<button class="chip" data-sf="${st.id}">${st.name}</button>`; }).join('')}
    </div>
    <div id="sres" class="list"></div>`;
  let sf = 'all';
  app.querySelectorAll('#stageFilter [data-sf]').forEach(function (el) {
    el.onclick = function () {
      sf = el.dataset.sf;
      app.querySelectorAll('#stageFilter .chip').forEach(function (c) { c.classList.toggle('on', c === el); });
      render();
    };
  });
  const inp = $('#sq'); inp.focus();
  const render = () => {
    const q = snorm(inp.value);
    const box = $('#sres');
    if (q.length < 2) {
      const POP = ['رياضيات', 'علوم', 'فيزياء', 'كيمياء', 'أحياء', 'لغة عربية', 'English', 'Français', 'تاريخ', 'جغرافيا'];
      const avail = POP.filter(function (p) { return CAT.some(function (b) { return snorm(b.s).indexOf(snorm(p)) >= 0; }); });
      const recents = searchesGet();
      box.innerHTML = `<div class="empty" style="padding:12px 6px 6px">اكتب حرفين على الأقل، أو اختار مادة:</div>
        <div class="chips">${avail.map(function (p) { return `<button class="chip" data-pop="${esc(p)}">${esc(p)}</button>`; }).join('')}</div>
        ${recents.length ? `<div class="empty" style="padding:14px 6px 6px">آخر أسئلتك:</div>
        <div class="chips">${recents.map(function (t) { return `<button class="chip" data-recent="${esc(t)}">${esc(t.slice(0, 28))}</button>`; }).join('')}</div>` : ''}`;
      box.querySelectorAll('[data-pop]').forEach(function (el) {
        el.onclick = function () { inp.value = el.dataset.pop; render(); };
      });
      box.querySelectorAll('[data-recent]').forEach(function (el) {
        el.onclick = function () { inp.value = el.dataset.recent; render(); };
      });
      return;
    }
    const stObj = STAGES.filter(function (x) { return x.id === sf; })[0];
    const hits = CAT.filter(function (b) {
      const match = snorm(b.s).indexOf(q) >= 0 || snorm(GNAME[b.g] || '').indexOf(q) >= 0 || snorm(b.id).indexOf(q) >= 0;
      return match && (!stObj || stObj.grades.indexOf(b.g) >= 0);
    }).slice(0, 60);
    const noteHits = notesAll().filter(function (x) { return snorm(x.t).indexOf(q) >= 0 || snorm((CAT.find(function (b) { return b.id === x.id; }) || {}).s || '').indexOf(q) >= 0; }).slice(0, 10);
    const noteHtml = noteHits.length
      ? `<div class="section-title"><h2>ملاحظاتك فيها «${esc(inp.value)}»</h2><span>${noteHits.length}</span></div>
         <div class="list">${noteHits.map(function (x) {
           const bk = CAT.find(function (b) { return b.id === x.id; }) || { s: x.id };
           return `<div class="row" data-noteopen="${esc(x.id)}"><div class="thumb">📝</div>
             <div class="meta"><b>${esc(bk.s)}</b><small>${esc(x.t.slice(0, 50))}</small></div><span class="arrow">›</span></div>`;
         }).join('')}</div>`
      : '';
    const savedHits = savedGet().filter(function (x) {
      return snorm(x.q || '').indexOf(q) >= 0 || snorm(x.a || '').indexOf(q) >= 0 || snorm(x.bn || '').indexOf(q) >= 0;
    }).slice(0, 12);
    const savedHtml = savedHits.length
      ? `<div class="section-title"><h2>إجابات محفوظة فيها «${esc(inp.value)}»</h2><span>${savedHits.length}</span></div>
         <div class="list">${savedHits.map(function (x) {
           return `<div class="row" data-savedbook="${esc(x.b || '')}"><div class="thumb">⭐</div>
             <div class="meta"><b>${esc(x.q || 'إجابة')}</b><small>${esc((x.bn || '').slice(0, 34))} · ص ${(x.pages || []).slice(0, 3).join(', ')}</small></div>
             <span class="arrow">›</span></div>`;
         }).join('')}</div>`
      : '';
    if (!hits.length && !savedHits.length && !noteHits.length) { box.innerHTML = '<div class="empty" style="padding:18px 6px">مفيش نتايج. جرّب كلمة تانية.</div>'; return; }
    box.innerHTML = noteHtml + savedHtml + hits.map(function (b) {
      return `<div class="row${b.ix ? '' : ' off'}" data-sb="${b.id}" data-on="${b.ix ? 1 : 0}">
        <div class="thumb">${ICON[b.grp] || '📘'}</div>
        <div class="meta"><b>${esc(b.s)}</b><small>${GNAME[b.g] || b.g} · ${b.p || ''} صفحة</small></div>
        <span class="badge soon">${b.ix ? 'شات' : 'قريب'}</span><span class="arrow">›</span></div>`;
    }).join('');
    box.querySelectorAll('[data-noteopen]').forEach(function (el) {
      el.onclick = function () {
        const bk = CAT.find(function (x) { return x.id === el.dataset.noteopen; });
        if (!bk) { toast('الكتاب مش متاح دلوقتي'); return; }
        S.book = bk; S.grade = bk.g;
        S.stage = (STAGES.find(function (st) { return st.grades.indexOf(bk.g) >= 0; }) || {}).id || S.stage;
        save(); viewBook();
        const nb = $('#openNote'); if (nb) nb.onclick();
      };
    });
    box.querySelectorAll('[data-savedbook]').forEach(function (el) {
      el.onclick = function () {
        const id = el.dataset.savedbook;
        const bk = CAT.find(function (x) { return x.id === id; });
        if (!bk) { toast('الكتاب مش متاح دلوقتي'); return; }
        S.book = bk; S.grade = bk.g;
        S.stage = (STAGES.find(function (st) { return st.grades.indexOf(bk.g) >= 0; }) || {}).id || S.stage;
        save(); viewBook();
      };
    });
    box.querySelectorAll('[data-sb]').forEach(function (el) {
      el.onclick = function () {
        if (el.dataset.on !== '1') { toast('الكتاب ده لسه بيتفهرس'); return; }
        S.book = CAT.find(function (x) { return x.id === el.dataset.sb; });
        S.stage = (STAGES.find(function (st) { return st.grades.indexOf(S.book.g) >= 0; }) || {}).id || S.stage;
        S.grade = S.book.g; S.msgs = []; save(); viewBook();
      };
    });
  };
  inp.addEventListener('input', render);
  render();
}

/* ---------- favourites view ---------- */
function viewFavs() {
  S.view = 'favs';
  setTop(true, null); chrome(false);
  $('#brandSub').textContent = 'محفوظاتي';
  app.innerHTML = `
    <div class="searchbox"><input id="fq" type="text" placeholder="دوّر في المحفوظات… اسم كتاب أو كلمة في إجابة" autocomplete="off"><span>🔍</span></div>
    <div id="fbody"></div>`;
  const inp = $('#fq');
  const render = function () {
    const q = snorm(inp.value);
    const favs = favGet().map(function (id) { return CAT.find(function (b) { return b.id === id; }); })
      .filter(Boolean)
      .filter(function (b) { return !q || snorm(b.s).indexOf(q) >= 0 || snorm(GNAME[b.g] || '').indexOf(q) >= 0; });
    const saved = savedGet().filter(function (x) {
      return !q || snorm(x.q || '').indexOf(q) >= 0 || snorm(x.a || '').indexOf(q) >= 0 || snorm(x.bn || '').indexOf(q) >= 0;
    });
    const rowB = function (b) { return `<div class="row" data-fb="${b.id}">
        <div class="thumb">${ICON[b.grp] || '📘'}</div>
        <div class="meta"><b>${esc(b.s)}</b><small>${GNAME[b.g] || b.g}</small></div>
        <span class="arrow">›</span></div>`; };
    $('#fbody').innerHTML = `
      <div class="section-title"><h2>الكتب المحفوظة</h2><span>${num(favs.length)} ${favs.length === 1 ? 'كتاب' : 'كتب'}</span></div>
      <div class="list">${favs.length ? favs.map(rowB).join('') : `<div class="empty" style="padding:16px 6px">${q ? 'مفيش كتاب محفوظ بالاسم ده.' : 'مفيش كتب محفوظة. دوس ☆ في أي كتاب تحبه.'}${q ? '' : '<br><button class="cta" data-cta="study">اختار كتاب تذاكره ›</button>'}</div>`}</div>
      <div class="section-title"><h2>ملاحظاتي</h2><span>${num(notesAll().length)} ${notesAll().length === 1 ? 'ملاحظة' : 'ملاحظات'}</span></div>
    <div class="list">${notesAll().length ? notesAll().map(function (x) {
      const bk = CAT.find(function (b) { return b.id === x.id; }) || { s: x.id };
      return `<div class="row" data-noteopen2="${esc(x.id)}"><div class="thumb">📝</div>
        <div class="meta"><b>${esc(bk.s)}</b><small>${esc(x.t.slice(0, 60))}</small></div><span class="arrow">›</span></div>`;
    }).join('') : '<div class="empty" style="padding:16px 6px">مفيش ملاحظات لسه. دوس «📝 ملاحظاتي» جوه أي كتاب.</div>'}</div>
    <div class="section-title"><h2>إجابات حفظتها</h2><span>${num(saved.length)} ${saved.length === 1 ? 'إجابة' : 'إجابات'}${saved.length ? ' · <button class="mini del" id="clearSaved">امسح الكل</button>' : ''}</span></div>
      <div class="list">${saved.length ? saved.map(function (x) {
        return `<div class="row saved-row" data-savedopen="${esc(x.b || '')}"><div class="thumb">⭐</div>
          <div class="meta"><b>${esc(x.q || 'إجابة')}</b><small>${esc((x.bn || '').slice(0, 40))} · ص ${(x.pages || []).slice(0, 3).join(', ')}</small></div>
          <button class="mini del" data-del="${x.ts}">حذف</button></div>`;
      }).join('') : `<div class="empty" style="padding:16px 6px">${q ? 'مفيش إجابة محفوظة فيها الكلمة دي.' : 'مفيش إجابات محفوظة. دوس «حفظ» تحت أي إجابة.'}</div>`}</div>`;
    $('#fbody').querySelectorAll('[data-cta]').forEach(function (el) {
      el.onclick = function () { goTab(el.dataset.cta); };
    });
    $('#fbody').querySelectorAll('[data-fb]').forEach(function (el) {
      el.onclick = function () { S.book = CAT.find(function (b) { return b.id === el.dataset.fb; }); S.grade = S.book.g; save(); viewBook(); };
    });
    const cs2 = $('#clearSaved');
    if (cs2) cs2.onclick = function () { lsSet('nx_saved', []); render(); toast('اتمسحت كل الإجابات المحفوظة'); };
    $('#fbody').querySelectorAll('[data-noteopen2]').forEach(function (el) {
      el.onclick = function () {
        const bk = CAT.find(function (b) { return b.id === el.dataset.noteopen2; });
        if (!bk) { toast('الكتاب مش متاح دلوقتي'); return; }
        S.book = bk; S.grade = bk.g;
        S.stage = (STAGES.find(function (st) { return st.grades.indexOf(bk.g) >= 0; }) || {}).id || S.stage;
        save(); viewBook();
        const nb2 = $('#openNote'); if (nb2) nb2.onclick();
      };
    });
    $('#fbody').querySelectorAll('[data-savedopen]').forEach(function (el) {
      el.onclick = function () {
        const bk = CAT.find(function (b) { return b.id === el.dataset.savedopen; });
        if (!bk) { toast('الكتاب مش متاح دلوقتي'); return; }
        S.book = bk; S.grade = bk.g;
        S.stage = (STAGES.find(function (st) { return st.grades.indexOf(bk.g) >= 0; }) || {}).id || S.stage;
        save(); viewBook();
      };
    });
    $('#fbody').querySelectorAll('[data-del]').forEach(function (el) {
      el.onclick = function (ev) { ev.stopPropagation(); savedDel(Number(el.dataset.del)); render(); };
    });
  };
  inp.addEventListener('input', render);
  render();
}

/* ---------- progress view ---------- */
/* ---------- lessons: the lesson as a unit (title + page range + actions) ---------- */
function lessonDoneGet() { return lsGet('nx_ldone', {}); }
function lessonKey(bid, i) { return bid + '#' + i; }
function lessonDoneToggle(bid, i) {
  const m = lessonDoneGet(), k = lessonKey(bid, i);
  if (m[k]) delete m[k]; else m[k] = Date.now();
  lsSet('nx_ldone', m);
  return !!m[k];
}
function genOnlyLessons(id, have) {
  /* lessons written into data/gen.js that the book's map does not know about */
  const g = window.__GEN__ || {};
  const seen = {};
  (have || []).forEach(function (x) { seen[String(x.from)] = 1; });
  const out = [];
  Object.keys(g).forEach(function (k) {
    const i = k.indexOf(':');
    if (i < 0 || k.slice(0, i) !== id) return;
    const e = g[k];
    if (!e || !e.from) return;
    if (seen[String(e.from)]) return;
    seen[String(e.from)] = 1;
    out.push({ from: e.from, to: e.to || e.from, title: e.t || '', gen: true });
  });
  return out;
}
function mergeGenLessons(id, v) {
  const extra = genOnlyLessons(id, v);
  if (!extra.length) return v;
  return v.concat(extra).sort(function (a, b) { return (a.from || 0) - (b.from || 0); });
}
async function lessonsFor(id) {
  const ck = 'nx_les_v2_' + id;
  const c = lsGet(ck, null);
  if (c && c.v && c.v.length) { S.folio = c.folio || null; return mergeGenLessons(id, c.v); }
  try {
    const r = await fetch(CHAT_API + '/v1/lessons?book=' + encodeURIComponent(id));
    if (r.ok) {
      const j = await r.json();
      const v = (j.lessons || []).filter(function (x) { return x && x.title && x.from; });
      if (v.length) lsSet(ck, { t: Date.now(), v: v, folio: j.folio || null });
      S.folio = j.folio || null;
      return mergeGenLessons(id, v);
    }
  } catch (e) {}
  return mergeGenLessons(id, (c && c.v) || []);
}
function synthBlocks(b) {
  const n = parseInt(b && b.p, 10) || 0;
  if (!n) return [];
  const out = [];
  for (let s = 1; s <= n; s += 10) out.push({ from: s, to: Math.min(n, s + 9), title: '', synth: true });
  return out;
}
async function viewLessons() {
  const b = S.book;
  if (!b) return;
  S.view = 'lessons';
  document.body.classList.add('lesson-mode');
  setHash('#lessons=' + b.id);
  app.innerHTML = `<div class="phead"><b>دروس ${esc(b.s)}</b><button class="mini" id="closeLessons" aria-label="إغلاق">✕</button></div>
    <div id="lbody"><div class="skeleton"></div><div class="skeleton" style="margin-top:10px"></div></div>`;
  const cl = $('#closeLessons');
  if (cl) cl.onclick = function () { S.view = null; viewBook(); };
  let L = await lessonsFor(b.id);
  let synth = false;
  if (!L.length) { L = synthBlocks(b); synth = L.length > 0; }
  S.lessons = L;
  const body = $('#lbody');
  if (!body) return;
  if (synth) {
    L = L.map(function (x, i) { return { from: x.from, to: x.to, title: 'الجزء ' + ar(i + 1), synth: true }; });
    S.lessons = L;
  }
  if (!L.length) {
    body.innerHTML = `<div class="empty" style="padding:18px 8px">
      <b>خريطة دروس الكتاب ده لسه بتتجهز</b>
      <div style="margin-top:8px">تقدر تسأل في أي درس دلوقتي — إحنا بنجهز الدروس كتاب كتاب.</div>
      <div style="margin-top:14px"><button class="chip" id="askFirst">اشرحلي الدرس الأول</button></div></div>`;
    const a = $('#askFirst');
    if (a) a.onclick = function () { S.view = null; viewBook(); ask('اشرح الدرس الأول'); };
    return;
  }
  const done = lessonDoneGet();
  const dn = L.filter(function (l, i) { return done[lessonKey(b.id, i)]; }).length;
  const headNote = synth ? `<div class="lnote">الكتاب ده لسه من غير تقسيم دروس — قسمناه أجزاء 10 صفحات عشان تقدر تذاكر منه.</div>` : '';
  body.innerHTML = headNote + `<div class="lhead"><span>${ar(L.length)} ${synth ? 'جزء' : 'درس'}</span><span>خلصت ${ar(dn || 0)}</span></div>
    <div class="list">${L.map(function (l, i) {
      const isd = !!done[lessonKey(b.id, i)];
      return `<div class="row lrow" data-lesson="${i}"><div class="thumb">${ar(i + 1)}</div>
        <div class="meta"><b>${esc(l.title)}</b><small><bdi dir="rtl">${rangeLabel(l)}</bdi></small></div>
        <span class="arrow">${isd ? ic('checkCircle') : '›'}</span></div>`;
    }).join('')}</div>`;
  body.querySelectorAll('[data-lesson]').forEach(function (el) {
    el.onclick = function () { viewLesson(parseInt(el.dataset.lesson, 10)); };
  });
}
/* explanations generated once and shipped inside the app (data/gen.js) — they answer with no network */
const GEN = (typeof window !== 'undefined' && window.__GEN__) || {};
async function lessonContentFor(bookId, from, to) {
  const g = GEN[bookId + ':' + from];
  if (g && g.e) {
    return { ok: true, generated: true, title: g.t || '', book: bookId, from: from, to: to,
      explain: [{ t: g.e, p: from }], qa: g.qa || [], summary: [], terms: [], goals: [], definitions: [], mistakes: [], questions: [], keywords: [] };
  }
  const ck = 'nx_lc2_' + bookId + '_' + from + '_' + to;
  const c = lsGet(ck, null);
  if (c && c.d && Date.now() - (c.t || 0) < 3 * 864e5) return c.d;
  try {
    const r = await fetch(CHAT_API + '/v1/lesson?book=' + encodeURIComponent(bookId) + '&from=' + from + '&to=' + to);
    if (r.ok) { const j = await r.json(); if (j && j.ok) { lsSet(ck, { t: Date.now(), d: j }); return j; } }
  } catch (e) {}
  return (c && c.d) || null;
}
function pgChip(bookUrl, p) {
  if (!p) return '';
  return `<a class="pgchip" href="${esc(bookUrl || '')}#page=${p}" target="_blank" rel="noopener">ص ${ar(p)}</a>`;
}
function lessonSection(title, inner, count) {
  if (!inner) return '';
  return `<div class="lsec"><h3>${title}${count ? ` <span class="lcount">${ar(count)}</span>` : ''}</h3>${inner}</div>`;
}
function renderLessonContent(b, L, d) {
  const url = b.u || '';
  const parts = [];
  if (d.thin && d.note) parts.push(`<div class="lnote">${esc(d.note)}</div>`);
  if (d.goals && d.goals.length) {
    parts.push(lessonSection('أهداف الدرس', d.goals.map(g => `<div class="litem">${esc(g.t)}${pgChip(url, g.p)}</div>`).join(''), d.goals.length));
  }
  if (d.explain && d.explain.length) {
    parts.push(lessonSection('الشرح', d.explain.map(e => `<div class="litem lpara">${d.generated ? fmt(e.t) : esc(e.t)}${pgChip(url, e.p)}</div>`).join('')));
  }
  if (d.summary && d.summary.length) {
    parts.push(lessonSection('ملخص', d.summary.map(x => `<div class="litem">${esc(x.t)}${pgChip(url, x.p)}</div>`).join(''), d.summary.length));
  }
  if (d.qa && d.qa.length) {
    parts.push(lessonSection('أسئلة', `<div class="qalist">${d.qa.map(function (x, i) {
      let way;
      if (x.opts && x.opts.length) {
        way = `<div class="qopts">${x.opts.map(function (o, j) {
          return `<button class="qopt" data-qo="${i}" data-j="${j}">${fmtInline(o)}</button>`;
        }).join('')}</div><div class="qfb" id="qfb${i}"></div>`;
      } else if (x.ans) {
        way = `<div class="qask"><input class="qinp" id="qin${i}" inputmode="text" autocomplete="off" placeholder="اكتب إجابتك…"><button class="qbtn" data-qchk="${i}">تحقق</button></div><div class="qfb" id="qfb${i}"></div>`;
      } else {
        way = `<button class="qbtn" data-qshow="${i}">جرّبت؟ شوف الحل</button><div class="qbody hidden" id="qbody${i}"></div>`;
      }
      return `<div class="qcard" data-qc="${i}">
        <div class="qq"><b>${ar(i + 1)}.</b> ${fmtInline(x.q)}</div>
        ${way}
      </div>`;
    }).join('')}</div>`, d.qa.length));
  }
  if (d.terms && d.terms.length) {
    parts.push(lessonSection('مصطلحات', d.terms.map(x => `<div class="litem"><b>${esc(x.t)}</b> — ${esc(x.d)}${pgChip(url, x.p)}</div>`).join(''), d.terms.length));
  }
  if (d.mistakes && d.mistakes.length) {
    parts.push(lessonSection('أخطاء شائعة', d.mistakes.map(x => `<div class="litem">${esc(x.t)}${pgChip(url, x.p)}</div>`).join(''), d.mistakes.length));
  }
  if (d.questions && d.questions.length) {
    parts.push(lessonSection('أسئلة على الدرس', d.questions.map((x, i) => `<div class="litem"><span class="qn">${ar(i + 1)}</span> ${esc(x.t)}${pgChip(url, x.p)}</div>`).join(''), d.questions.length));
  }
  if (!parts.length) parts.push(`<div class="lnote">الصفحات دي فيها نص قليل — اسألني في الدرس وأنا أجاوبك من صفحاته.</div>`);
  return parts.join('');
}

/* ---------- practice questions generated from the lesson's own text ---------- */
function buildDrill(d, n) {
  const qs = [];
  const terms = (d.terms || []).filter(x => x && x.t && x.d && x.d.length > 12);
  const defs = terms.map(x => ({ t: x.t, d: x.d, p: x.p }));
  const pool = defs.map(x => x.d);
  defs.forEach(function (x, i) {
    if (qs.length >= (n || 4)) return;
    const opts = [x.d];
    const others = pool.filter(function (y, j) { return j !== i && y !== x.d; });
    for (let k = 0; k < 3 && others.length; k++) {
      const pick = others.splice(Math.floor(Math.random() * others.length), 1)[0];
      if (opts.indexOf(pick) < 0) opts.push(pick);
    }
    if (opts.length < 3) return;
    const order = opts.slice().sort(function () { return Math.random() - 0.5; });
    qs.push({ q: 'إيه المقصود بـ «' + x.t + '»؟', opts: order, right: x.d, why: x.d, p: x.p });
  });
  if (qs.length < 2) {
    const sums = (d.summary || []).filter(x => x && x.t && x.t.length > 40);
    sums.slice(0, 3).forEach(function (x) {
      const words = x.t.replace(/[.،,]/g, ' ').split(/\s+/).filter(w => w.length > 3);
      if (words.length < 5) return;
      const key = words[Math.floor(words.length / 2)];
      const blanked = x.t.replace(key, 'ــــــ');
      const opts = [key];
      const distr = words.filter(w => w !== key);
      for (let k = 0; k < 3 && distr.length; k++) opts.push(distr.splice(Math.floor(Math.random() * distr.length), 1)[0]);
      const order = opts.slice().sort(function () { return Math.random() - 0.5; });
      qs.push({ q: 'كمّل: ' + blanked, opts: order, right: key, why: x.t, p: x.p });
    });
  }
  return qs.slice(0, n || 4);
}
function drillHtml(d) {
  const qs = buildDrill(d, 4);
  if (!qs.length) return '';
  S.drill = { qs: qs, picked: {} };
  const LET = ['أ', 'ب', 'ج', 'د'];
  return `<div class="lsec" id="drillSec"><h3>اختبر نفسك في الدرس <span class="lcount">${ar(qs.length)} أسئلة</span></h3>
    ${qs.map(function (q, i) {
      return `<div class="ditem" data-dq="${i}"><b>${ar(i + 1)}. ${esc(q.q)}</b>
        <div class="dopts">${q.opts.map(function (o, j) {
          return `<button class="dopt" data-dq="${i}" data-do="${j}"><i class="dlet">${LET[j] || ar(j + 1)}</i><span>${esc(o.length > 90 ? o.slice(0, 90) + '…' : o)}</span></button>`;
        }).join('')}</div>
        <div class="dwhy hidden" id="dwhy${i}"></div></div>`;
    }).join('')}
    <div class="dscore hidden" id="dscore"></div></div>`;
}
function ansNorm(t) {
  return String(t == null ? '' : t)
    .replace(/[\u0660-\u0669]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
    .replace(/[\u066B]/g, '.')            /* ٫ Arabic decimal separator */
    .replace(/[\u066C]/g, ',')            /* ٬ Arabic thousands separator */
    .replace(/[{}()\[\]]/g, '')
    .replace(/[،;]/g, ',')
    .replace(/\s+/g, '')
    .replace(/^(x|س|y|ص|ر)=/i, '')
    .replace(/^الاجابه:?/, '')
    .replace(/[؟?!]/g, '')
    .toLowerCase();
}
function ansNum(s) {
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return parseFloat(s);
}
function ansMatch(given, expect) {
  const g = ansNorm(given);
  if (!g) return false;
  const alts = String(expect).split('|').map(ansNorm);
  const sorted = function (s) { return s.split(',').filter(Boolean).sort().join(','); };
  const gn = ansNum(g);
  return alts.some(function (e) {
    if (g === e) return true;
    if (sorted(g) === sorted(e)) return true;
    const en = ansNum(e);
    /* 5.0 · 5٫0 · 5 all mean five */
    if (gn !== null && en !== null && Math.abs(gn - en) < 1e-9) return true;
    /* a set written in any order, numerically equal: 3,-3 == -3,3 == 3.0,-3 */
    if (gn === null) {
      const gs = g.split(',').filter(Boolean).map(ansNum);
      const es = e.split(',').filter(Boolean).map(ansNum);
      if (gs.length > 1 && gs.length === es.length && gs.every(function (x) { return x !== null; }) &&
          es.every(function (x) { return x !== null; }) &&
          gs.slice().sort(function (a, b) { return a - b; }).join(',') === es.slice().sort(function (a, b) { return a - b; }).join(',')) return true;
    }
    return false;
  });
}
function bindQA(b, l, d) {
  const box = $('#lbody') || app;
  if (!box || !d || !d.qa) return;
  /* one recorder for both kinds of question: typed answers and multiple choice */
  const stat = function (ok) {
    const st = lsGet('nx_qstats', {}) || {};
    if (ok) st.ok = (st.ok || 0) + 1; else st.no = (st.no || 0) + 1;
    lsSet('nx_qstats', st);
    try { progBump('q', b && b.id); } catch (e) {}
  };
  const finish = function (card, item, ok) {
    if (card) card.classList.add(ok ? 'done-ok' : 'done-no');
    if (!ok && b) wrongAdd(b.id, { q: item.q, a: item.a, p: null, ts: Date.now() });
    stat(ok);
    if (ok) toast('برافو! إجابة صح');
  };
  const reveal = function (card, item) {
    /* the explanation enters the DOM only now, after the student has answered */
    if (!card || card.querySelector('.qans')) return;
    const ex = document.createElement('div');
    ex.className = 'qans';
    ex.innerHTML = fmt(item.a);
    card.appendChild(ex);
  };
  box.querySelectorAll('.qcard').forEach(function (card) {
    const i = parseInt(card.dataset.qc, 10);
    const item = d.qa[i] || { a: '' };
    /* multiple choice: one attempt, then the right option is marked */
    card.querySelectorAll('[data-qo]').forEach(function (ob) {
      ob.onclick = function () {
        if (card.dataset.done === '1') return;
        card.dataset.done = '1';
        const j = parseInt(ob.dataset.j, 10);
        const ok = j === (item.c || 0);
        card.querySelectorAll('[data-qo]').forEach(function (o2) { o2.disabled = true; });
        ob.classList.add(ok ? 'right' : 'wrong');
        if (!ok) {
          const rc = card.querySelector('[data-j="' + (item.c || 0) + '"]');
          if (rc) rc.classList.add('right');
        }
        const fb = card.querySelector('.qfb');
        if (fb) { fb.className = 'qfb ' + (ok ? 'good' : 'bad'); fb.textContent = ok ? 'صح ✓' : 'مش صح — الصح مظلل، واقرا التفسير تحت'; }
        reveal(card, item);
        finish(card, item, ok);
      };
    });
    /* typed answer: the student writes, then presses تحقق */
    const inp = card.querySelector('.qinp');
    const chk = card.querySelector('[data-qchk]');
    if (inp && chk) {
      const submit = function () {
        if (card.dataset.done === '1') return;
        if (!String(inp.value || '').trim()) { inp.focus(); return; }
        card.dataset.done = '1';
        const ok = ansMatch(inp.value, item.ans);
        const fb = card.querySelector('.qfb');
        if (fb) { fb.className = 'qfb ' + (ok ? 'good' : 'bad'); fb.textContent = ok ? 'صح ✓' : 'مش صح — شوف الحل تحت'; }
        reveal(card, item);
        finish(card, item, ok);
        chk.disabled = true; inp.disabled = true;
      };
      chk.onclick = submit;
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    }
  });
  /* legacy: questions with no answer and no options still reveal on a tap */
  box.querySelectorAll('[data-qshow]').forEach(function (btn) {
    btn.onclick = function () {
      const i = parseInt(btn.dataset.qshow, 10);
      const body = document.getElementById('qbody' + i);
      const item = d.qa[i] || { a: '' };
      if (body) {
        body.innerHTML = `<div class="qans">${fmt(item.a)}</div>
          <div class="qrep"><span>عرفت تحلها؟</span>
            <button class="mini ok" data-qok="${i}">أيوه، حليتها</button>
            <button class="mini bad" data-qno="${i}">لأ، مش عرفت</button>
          </div>`;
        body.classList.remove('hidden');
        body.querySelectorAll('[data-qok]').forEach(function (k) {
          k.onclick = function () { stat(true); const c = k.closest('.qcard'); if (c) c.classList.add('done-ok'); toast('برافو! اتسجلت في تقدمك'); };
        });
        body.querySelectorAll('[data-qno]').forEach(function (k) {
          k.onclick = function () { stat(false); const c = k.closest('.qcard'); if (c) c.classList.add('done-no'); if (b) wrongAdd(b.id, { q: item.q, a: item.a, p: null, ts: Date.now() }); toast('متزعلش — السؤال راح لـ«أخطائي»'); };
        });
      }
      btn.classList.add('hidden');
    };
  });
}
function bindDrill(b, l) {
  const box = $('#drillSec');
  if (!box || !S.drill) return;
  const d = S.drill;
  box.querySelectorAll('.dopt').forEach(function (btn) {
    btn.onclick = function () {
      const qi = parseInt(btn.dataset.dq, 10), oi = parseInt(btn.dataset.do, 10);
      if (d.picked[qi] !== undefined) return;
      const q = d.qs[qi];
      const chosen = q.opts[oi];
      const ok = chosen === q.right;
      d.picked[qi] = oi;
      box.querySelectorAll(`.dopt[data-dq="${qi}"]`).forEach(function (o) {
        const v = q.opts[parseInt(o.dataset.do, 10)];
        if (v === q.right) o.classList.add('ok');
        else if (v === chosen) o.classList.add('bad');
        o.disabled = true;
      });
      const why = $('#dwhy' + qi);
      if (why) {
        why.classList.remove('hidden');
        why.innerHTML = `${ok ? ic('checkCircle') : ic('close')} ${ok ? 'صح' : 'غلط'} — الإجابة: <b>${esc(q.right.length > 120 ? q.right.slice(0, 120) + '…' : q.right)}</b> ${pgChip(b.u || '', q.p)}${(q.why && q.why !== q.right) ? `<div class="dwhytext">${esc(q.why)}</div>` : ''}`;
      }
      if (!ok) { try { wrongAdd(b.id, { q: q.q, a: q.right, p: q.p }); } catch (e) {} }
      const total = d.qs.length, done = Object.keys(d.picked).length;
      let right = 0;
      for (const k in d.picked) { if (d.qs[k].opts[d.picked[k]] === d.qs[k].right) right++; }
      const sc = $('#dscore');
      if (sc) { sc.classList.remove('hidden'); sc.innerHTML = `نتيجتك: ${ar(right)} من ${ar(total)}${done === total ? (right === total ? ' — تمام كده' : '') : ' — فاضل ' + ar(total - done)}`; }
      try { if (typeof bumpProgress === 'function') bumpProgress(); } catch (e) {}
    };
  });
}

async function viewLesson(i) {
  const b = S.book, L = S.lessons || [], l = L[i];
  if (!b || !l) { viewLessons(); return; }
  S.view = 'lesson';
  S.lessonIdx = i;
  document.body.classList.add('lesson-mode');
  try { lsSet('nx_last', { book: b.id, idx: i, title: l.title, from: l.from, to: l.to, ts: Date.now() }); } catch (e) {}
  const done = lessonDoneGet(), isd = !!done[lessonKey(b.id, i)];
  const g0 = GEN[b.id + ':' + l.from];
  const shownTitle = (g0 && g0.t) ? g0.t : l.title;
  app.innerHTML = `<div class="phead"><b>${esc(shownTitle)}</b><button class="mini" id="closeLesson" aria-label="إغلاق">✕</button></div>
    <div class="lesson-card">
      <div class="lmeta"><span class="lpill"><bdi dir="rtl">${rangeLabel(l)}</bdi></span>${(l.to >= l.from) ? `<span class="lpill"><bdi>${ar(l.to - l.from + 1)}</bdi> صفحة</span>` : ''}${isd ? '<span class="lpill done">مخلص</span>' : ''}</div>
      ${l.kw && l.kw.length ? `<div class="lkw">${l.kw.slice(0, 5).map(k => `<span class="kwchip">${esc(k)}</span>`).join('')}</div>` : ''}
      <button class="lbtn primary" id="lExplain">${ic('chat')} اشرحلي الدرس</button>
      <button class="lbtn" id="lQuiz">${ic('target')} امتحنّي في الدرس</button>
      <button class="lbtn ghost" id="lDone">${isd ? ic('checkCircle') + ' خلصته' : ic('check') + ' علّم إنك خلصته'}</button>
      <a class="lbtn ghost" href="${esc(b.u || '')}#page=${l.from}" target="_blank" rel="noopener">${ic('openbook')} افتح الصفحات في الكتاب</a>
    </div>
    <div id="lcontent"><div class="skeleton"></div><div class="skeleton" style="margin-top:10px"></div></div>`;
  const cb = $('#closeLesson'); if (cb) cb.onclick = function () { viewLessons(); };
  const ex = $('#lExplain');
  if (ex) ex.onclick = function () {
    S.view = null; S.mode = 'chat';
    document.querySelectorAll('.modechip').forEach(function (t) { t.classList.toggle('on', t.dataset.mode === 'chat'); });
    viewBook();
    ask('اشرح لي ' + l.title + ' (صفحات ' + l.from + ' إلى ' + l.to + ')');
  };
  const qz = $('#lQuiz');
  if (qz) qz.onclick = function () {
    S.view = null; S.mode = 'quiz';
    document.querySelectorAll('.modechip').forEach(function (t) { t.classList.toggle('on', t.dataset.mode === 'quiz'); });
    viewBook();
    ask('اعمل لي أسئلة على ' + l.title + ' (صفحات ' + l.from + ' إلى ' + l.to + ')');
  };
  const dn = $('#lDone');
  if (dn) dn.onclick = function () {
    const on = lessonDoneToggle(b.id, i);
    toast(on ? 'تمام — الدرس اتعلّم كمخلص' : 'اتشال من المخلص');
    viewLesson(i);
  };
  const d = await lessonContentFor(b.id, l.from, l.to);
  const box = $('#lcontent');
  if (!box) return;
  box.innerHTML = d ? (renderLessonContent(b, l, d) + drillHtml(d)) : `<div class="lnote">مش قادر أجيب نص الدرس دلوقتي — جرّب لما النت يرجع، أو دوس «افتح الصفحات في الكتاب».</div>`;
  if (d) { bindQA(b, l, d); bindDrill(b, l); }
}
function viewExams() {
  S.view = 'exams';
  setTop(false); chrome(false);
  $('#brandSub').textContent = 'اختبر نفسك على اللي ذاكرته';
  const last = lsGet('nx_last', null);
  const lastBook = last ? CAT.find(function (x) { return x.id === last.book; }) : null;
  const rec = recentGet().map(function (x) { return CAT.find(function (b) { return b.id === x.id; }); }).filter(Boolean).slice(0, 6);
  app.innerHTML = `
    <div class="hero"><h1>اختبر نفسك</h1><p>أسئلة من الدرس اللي اختارته، مش من الباب كله.</p></div>
    ${last && lastBook ? `<div class="section-title"><h2>آخر درس</h2><span>${esc(shortGrade(lastBook.g))}</span></div>
      <div class="list"><div class="row" id="examLast"><div class="thumb">${ic('target')}</div>
        <div class="meta"><b>${esc(last.title || lastBook.s)}</b><small>${esc(lastBook.s)} · ص ${ar(last.from)} – ${ar(last.to)}</small></div><span class="arrow">›</span></div></div>` : ''}
    <div class="section-title"><h2>اختبار سريع</h2><span>على أي كتاب فتحته</span></div>
    <div class="list">${rec.length ? rec.map(function (b) {
      return `<div class="row" data-exbook="${b.id}"><div class="thumb">${ICON[b.grp] || '📘'}</div>
        <div class="meta"><b>${esc(b.s)}</b><small>${esc(shortGrade(b.g))}</small></div><span class="arrow">›</span></div>`;
    }).join('') : '<div class="empty" style="padding:16px 6px">افتح أي كتاب الأول وهتلاقي هنا اختباراته.</div>'}</div>
    <div class="section-title"><h2>مراجعة</h2></div>
    <div class="list">
      <div class="row" id="examWrongs"><div class="thumb">${ic('list')}</div><div class="meta"><b>أخطائي</b><small>${ar(wrongGetAll().length)} سؤال غلطت فيه</small></div><span class="arrow">›</span></div>
      <div class="row" id="examCards"><div class="thumb">${ic('folder')}</div><div class="meta"><b>بطاقات المراجعة</b><small>من أخطائك ومحفوظاتك</small></div><span class="arrow">›</span></div>
    </div>`;
  const el = $('#examLast');
  if (el) el.onclick = function () { resumeLesson(); };
  const ew = $('#examWrongs'); if (ew) ew.onclick = function () { viewProgress(); };
  const ec = $('#examCards'); if (ec) ec.onclick = function () { viewCards('wrong'); };
  app.querySelectorAll('[data-exbook]').forEach(function (r) {
    r.onclick = function () {
      const b = CAT.find(function (x) { return x.id === r.dataset.exbook; });
      if (!b) return;
      S.book = b; S.grade = b.g; S.mode = 'quiz'; S.msgs = [];
      S.stage = (STAGES.find(function (st) { return st.grades.indexOf(b.g) >= 0; }) || {}).id || S.stage;
      save(); viewBook();
    };
  });
}

function viewProgress() {
  S.view = 'progress';
  setTop(true, null); chrome(false);
  $('#brandSub').textContent = 'تقدمي';
  const p = progGet();
  const used = Object.keys(p.books || {}).length;
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    last7.push({ k: k, n: p.days[k] || 0, lbl: ['أحد','اتنين','تلات','أربع','خميس','جمعة','سبت'][d.getDay()] });
  }
  const max = Math.max(1, Math.max.apply(null, last7.map(function (x) { return x.n; })));
  const top = Object.keys(p.books || {}).map(function (id) {
    const b = CAT.find(function (x) { return x.id === id; }) || { s: id, g: '' };
    return { s: b.s, g: GNAME[b.g] || '', n: (p.books[id].q || 0) + (p.books[id].quiz || 0) };
  }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
  app.innerHTML = `
    <div class="stats">
      <div class="stat"><b>${num(p.q || 0)}</b><small>سؤال</small></div>
      <div class="stat"><b>${num((lsGet('nx_qstats', {}) || {}).ok || 0)}</b><small>إجابة صح</small></div>
      <div class="stat"><b>${num((lsGet('nx_qstats', {}) || {}).no || 0)}</b><small>إجابة غلط</small></div>
      <div class="stat"><b>${num(p.quiz || 0)}</b><small>اختبار</small></div>
      <div class="stat"><b>${num(used)}</b><small>كتاب استخدمته</small></div>
      <div class="stat"><b>${num(streakDays())}</b><small>يوم متواصل</small></div>
    </div>
    <div class="goal-card">
      <div class="goal-top"><b>هدف النهاردة</b><span>${ar(todayCount())} من ${ar(goalGet())}</span></div>
      <div class="goal-bar"><i style="width:${Math.min(100, Math.round(100 * todayCount() / goalGet()))}%"></i></div>
      <small>${num(Math.min(100, Math.round(100 * todayCount() / goalGet())))}٪ من هدف النهاردة</small>
      <div class="goal-ctrl"><small>ظبّط هدفك اليومي</small><span class="grow"></span>
        <button class="mini" id="goalDown" aria-label="قلل الهدف">−</button>
        <b class="goal-num">${ar(goalGet())}</b>
        <button class="mini" id="goalUp" aria-label="زود الهدف">+</button></div>
    </div>
    <div class="cat-line">${(function () { const p = lsGet('nx_prog', {}) || {}; const d = Number(p.last || 0); return d ? 'آخر مذاكرة: ' + new Date(d).toLocaleDateString('ar-EG') : 'لسه مبدأتش — ابدأ بسؤال واحد'; })()}</div>
    <div class="section-title"><h2>سلسلة المذاكرة (14 يوم)</h2></div>
    <div class="streak">${(function () {
      const out = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        out.push(`<span class="sday${(p.days[k] || 0) ? ' on' : ''}" title="${k}">${(p.days[k] || 0) ? '✓' : '·'}</span>`);
      }
      return out.join('');
    })()}</div>
    <div class="section-title"><h2>آخر 7 أيام</h2></div>
    <div class="chart">${last7.map(function (x) {
      return `<div class="bar-wrap"><div class="bar" style="height:${Math.round(60 * x.n / max) + 6}px"></div><small>${x.lbl}</small><span>${x.n || ''}</span></div>`;
    }).join('')}</div>
    <div class="section-title"><h2>مراجعة</h2><span>${(function () { let n = 0; try { Object.keys(localStorage).filter(function (k) { return k.indexOf('nx_wrong_') === 0; }).forEach(function (k) { n += (JSON.parse(localStorage.getItem(k) || '[]') || []).length; }); } catch (e) {} return num(n); })()} سؤال غلطت فيه</span></div>
    <div class="list">
      <div class="row" id="goWrongs"><div class="thumb">📋</div>
        <div class="meta"><b>قائمة الأخطاء</b><small>كل الأسئلة اللي غلطت فيها، بالإجابة الصح</small></div><span class="arrow">›</span></div>
      <div class="row" id="cardsWrong"><div class="thumb">🗂️</div><div class="meta"><b>بطاقات من أخطائك</b><small>سؤال قدامك، ودوس تشوف الإجابة</small></div><span class="arrow">›</span></div>
      <div class="row" id="cardsSaved"><div class="thumb">⭐</div><div class="meta"><b>بطاقات من محفوظاتك</b><small>${num(savedGet().length)} إجابة</small></div><span class="arrow">›</span></div>
    </div>
    <div class="section-title"><h2>مراجعة سريعة</h2><span>${num(savedGet().length)} إجابة محفوظة</span></div>
    <div class="list"><div class="row" id="mkRevision"><div class="thumb">📄</div>
      <div class="meta"><b>اعمل ورقة مراجعة</b><small>تجميع الإجابات اللي حفظتها في نص واحد تشاركه</small></div>
      <span class="arrow">›</span></div></div>
    <div class="section-title"><h2>أكتر مواد بتذاكرها</h2></div>
    <div class="list">${top.length ? top.map(function (t) {
      return `<div class="row"><div class="thumb">📚</div><div class="meta"><b>${esc(t.s)}</b><small>${esc(t.g)}</small></div><span class="badge soon">${num(t.n)}</span></div>`;
    }).join('') : '<div class="empty" style="padding:16px 6px">لسه مبدأتش. اسأل أول سؤال.</div>'}</div>`;
  const cW = $('#cardsWrong'), cS = $('#cardsSaved');
  if (cW) cW.onclick = function () { viewCards('wrongs'); };
  if (cS) cS.onclick = function () { viewCards('saved'); };
  const gw = $('#goWrongs');
  if (gw) gw.onclick = function () {
    const items = [];
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf('nx_wrong_') === 0; }).forEach(function (k) {
        const id = k.slice(9);
        const bk = CAT.find(function (b) { return b.id === id; }) || { s: id };
        (JSON.parse(localStorage.getItem(k) || '[]') || []).forEach(function (x) { items.push({ bk: bk, x: x }); });
      });
    } catch (e) {}
    if (!items.length) { toast('مفيش أخطاء محفوظة — اعمل اختبار الأول'); return; }
    app.insertAdjacentHTML('afterbegin', `<div class="pagesbox" id="allWrong">
      <div class="phead"><b>أخطائي (${num(items.length)})</b><button class="mini" id="closeAllWrong">✕</button></div>
      ${items.slice(0, 20).map(function (it, i) {
        return `<div class="wrongitem"><b>${ar(i + 1)}. ${esc(it.x.q)}</b><small>${esc(it.bk.s)} · الصح: ${esc(it.x.ok || '—')}</small></div>`;
      }).join('')}
    </div>`);
    const c2 = $('#closeAllWrong'); if (c2) c2.onclick = function () { const bx = $('#allWrong'); if (bx) bx.remove(); };
  };
  const mk = $('#mkRevision');
  if (mk) mk.onclick = function () {
    const list = savedGet();
    if (!list.length) { toast('مفيش إجابات محفوظة لسه — دوس ⭐ تحت أي إجابة'); return; }
    const head = 'ورقة مراجعة — NEXORA\n' + new Date().toLocaleDateString('ar-EG') + '\n\n';
    const body = list.slice(0, 12).map(function (x, i) {
      return (i + 1) + ') ' + (x.q || '') + '\n' + String(x.a || '').trim() + '\n';
    }).join('\n');
    const wr = cardsFromWrongs().slice(0, 10).map(function (x, i) { return (i + 1) + ') ' + x.q + '\n   الصح: ' + (x.a || '—'); }).join('\n');
    const nts = notesAll().slice(0, 8).map(function (x) {
      const bk = CAT.find(function (b) { return b.id === x.id; }) || { s: x.id };
      return '📝 ' + bk.s + ': ' + x.t.trim();
    }).join('\n');
    shareText(head + body + (wr ? '\n--- أخطائي ---\n' + wr + '\n' : '') + (nts ? '\n--- ملاحظاتي ---\n' + nts : ''));
  };
  const gd = $('#goalDown'), gu = $('#goalUp');
  if (gd) gd.onclick = function () { goalSet(goalGet() - 1); viewProgress(); };
  if (gu) gu.onclick = function () { goalSet(goalGet() + 1); viewProgress(); };
}

/* ---------- events ---------- */
$('#backBtn').onclick = () => {
  if (S.view) { S.view = null; viewStages(); return; }
  if (S.book) { S.book = null; S.msgs = []; save(); viewSubjects(); }
  else if (S.grade) { S.grade = null; save(); viewGrades(); }
  else viewStages();
};
$('#sendBtn').onclick = () => { const v = $('#q').value; $('#q').value = ''; ask(v); };
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { const v = e.target.value; e.target.value = ''; syncSend(); ask(v); } });
$('#q').addEventListener('input', syncSend);
$('#themeBtn').onclick = themeToggle;
/* every view swap gets a short entrance so the app feels alive, in one place */
try {
  if (typeof MutationObserver !== 'undefined' && app) {
    let lastSwap = 0;
    new MutationObserver(function () {
      const now = Date.now();
      if (now - lastSwap < 30) return;
      lastSwap = now;
      app.classList.remove('vin');
      void app.offsetWidth;
      app.classList.add('vin');
    }).observe(app, { childList: true });
  }
} catch (e) {}
window.addEventListener('online', netState);
window.addEventListener('offline', netState);
function setMode(m) {
  if (S.mode === m) return;
  S.mode = m; S.msgs = [];
  document.querySelectorAll('.modechip').forEach(x => x.classList.toggle('on', x.dataset.mode === m));
  renderChat();
}
/* المذاكرة is the browse tab: same stage data, without the home dashboard around it */
function pruneStudy() {
  ['#onboard', '.hero', '.goal-card'].forEach(function (sel) {
    const el = document.querySelector(sel); if (el) el.remove();
  });
  const heads = [].slice.call(document.querySelectorAll('.section-title'));
  const tools = heads.filter(function (h) { return /أدواتك/.test(h.textContent || ''); })[0];
  if (tools) {
    const nxt = tools.nextElementSibling;
    tools.remove();
    if (nxt && nxt.classList && nxt.classList.contains('list')) nxt.remove();
  }
  const bs = $('#brandSub'); if (bs) bs.textContent = 'اختار مادتك وابدأ';
  heads.filter(function (h) { return /المرحلة الدراسية/.test(h.textContent || ''); }).forEach(function (h) { h.remove(); });
  const h1 = document.querySelector('.stage-grid');
  if (h1 && !document.querySelector('#studyLead')) {
    h1.insertAdjacentHTML('beforebegin', '<div class="hero" id="studyLead"><h1>اختار <b>مادتك</b> وابدأ</h1><p>كل كتاب من كتب الوزارة مفهرس — افتح المادة واسأل أو ذاكر درس درس.</p></div>');
  }
}
function markTab(id) {
  document.querySelectorAll('#tabbar .tab').forEach(function (t) { t.classList.toggle('active', t.dataset.tab === id); });
}
async function goTab(id) {
  S.tab = id;
  markTab(id);
  document.body.classList.remove('lesson-mode');
  if (id === 'home') { viewStages(); return; }
  if (id === 'study') { viewStages(); pruneStudy(); return; }
  if (id === 'library') { viewFavs(); return; }
  if (id === 'exams') { viewExams(); return; }
  if (id === 'progress') { viewProgress(); return; }
}
document.querySelectorAll('#tabbar .tab').forEach(function (t) {
  t.onclick = function () { goTab(t.dataset.tab); };
});
async function resumeLesson() {
  const last = lsGet('nx_last', null);
  if (!last) return;
  const b = CAT.find(function (x) { return x.id === last.book; });
  if (!b) { toast('الكتاب مش موجود في قائمتك'); return; }
  S.book = b; S.grade = b.g;
  S.stage = (STAGES.find(function (st) { return st.grades.indexOf(b.g) >= 0; }) || {}).id || S.stage;
  save(); setTop(true, b.u); chrome(true);
  $('#brandSub').textContent = b.s + ' · ' + shortGrade(b.g);
  const L = await lessonsFor(b.id);
  S.lessons = L;
  if (L[last.idx]) viewLesson(last.idx); else viewBook();
}

/* ---------- boot ---------- */
(async function boot() {
  applyTheme(); setFont(fontGet()); netState(); watchNumbers(); watchIcons(); markTab('home');
  app.innerHTML = '<div class="skeleton"></div><div class="skeleton" style="margin-top:12px"></div>';
  try {
    let live = null;
    try {
      const r = await fetch(API + '/app/data/catalog.json?t=' + Date.now(), { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); if (j && j.length) live = j; }
    } catch (e0) {}
    if (live) {
      CAT = live;
      try { localStorage.setItem('nx_cat', JSON.stringify(live)); } catch (e1) {}
      try { localStorage.setItem('nx_cat_ts', JSON.stringify(Date.now())); } catch (e3) {}
    } else {
      try { const c = localStorage.getItem('nx_cat'); if (c) CAT = JSON.parse(c); } catch (e2) {}
      if ((!CAT || !CAT.length) && window.__CATALOG__) CAT = window.__CATALOG__;
      if (!CAT) CAT = [];
    }
    const set = new Set(IX_IDS);
    CAT.forEach(function (b) { b.ix = (b.ix === true) || set.has(b.id); });
  } catch (e) { CAT = []; }
  checkUpdate();
  let hashTab = null;
  try { const mt = String(location.hash || '').match(/tab=([a-z]+)/); if (mt) hashTab = mt[1]; } catch (e) {}
  let hashBook = null, hashLessons = null, hashLesson = null;
  try {
    const mh = String(location.hash || '').match(/book=([A-Za-z0-9_\-]+)/); if (mh) hashBook = mh[1];
    const ml = String(location.hash || '').match(/lessons=([A-Za-z0-9_\-]+)/); if (ml) hashLessons = ml[1];
    const mn = String(location.hash || '').match(/lesson=([A-Za-z0-9_\-]+):(\d+)/); if (mn) { hashLessons = mn[1]; hashLesson = parseInt(mn[2], 10); }
  } catch (e) {}
  if (hashBook) {
    const hb = CAT.find(function (x) { return x.id === hashBook; });
    if (hb && hb.ix) {
      S.book = hb; S.grade = hb.g;
      S.stage = (STAGES.find(function (st2) { return st2.grades.indexOf(hb.g) >= 0; }) || {}).id || S.stage;
      save(); viewBook(); return;
    }
  }
  if (hashLessons) {
    const hlb = CAT.find(function (x) { return x.id === hashLessons; });
    if (hlb) {
      S.book = hlb; S.grade = hlb.g;
      S.stage = (STAGES.find(function (st3) { return st3.grades.indexOf(hlb.g) >= 0; }) || {}).id || S.stage;
      save(); setTop(true, hlb.u); chrome(true);
      $('#brandSub').textContent = hlb.s + ' · ' + shortGrade(hlb.g);
      const _L = await lessonsFor(hlb.id);
      S.lessons = _L;
      if (typeof hashLesson === 'number' && _L[hashLesson]) viewLesson(hashLesson);
      else viewLessons();
      return;
    }
  }
  if (!CAT || !CAT.length) {
    app.innerHTML = `<div class="empty" style="padding:36px 18px">
      <span class="big">📡</span>محتاج نت أول مرة عشان تنزّل قائمة الكتب.<br>
      لو النت شغال، دوس «جرّب تاني».
      <div style="margin-top:14px"><button class="chip" id="retryCat">جرّب تاني</button></div>
    </div>`;
    const rc = $('#retryCat');
    if (rc) rc.onclick = function () { try { location.reload(); } catch (e) { viewStages(); } };
    return;
  }
  if (hashTab) { goTab(hashTab); return; }
  const st = load();
  if (st.stage && st.grade) {
    S.stage = st.stage; S.grade = st.grade;
    const bk = CAT.find(b => b.id === st.book);
    if (bk && bk.ix) { S.book = bk; viewBook(); return; }
    viewSubjects(); return;
  }
  viewStages();
})();
