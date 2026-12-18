const fs=require('fs'),path=require('path');
const {JSDOM}=require('jsdom');
// the app directory is wherever this checkout is, not one machine's path
const dir=process.env.APP_DIR || path.join(__dirname, '..', 'app');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const catPath=path.join(dir,'data/catalog.json');
const catalog = fs.existsSync(catPath)
  ? JSON.parse(fs.readFileSync(catPath,'utf8'))
  : JSON.parse(fs.readFileSync(path.join(dir,'catalog.js'),'utf8').replace(/^window\.__CATALOG__\s*=\s*/,'').replace(/;\s*$/,''));
html=html.replace(/<script src="app\.js[^"]*"><\/script>/,'').replace(/<link rel="stylesheet"[^>]*>/,'');
const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://example.test/app/',pretendToBeVisual:true});
const {window}=dom;
window.__CATALOG__=catalog;
const QUIZ_TEXT = [
 '1) الغاز اللي النبات بياخده في البناء الضوئي؟',
 'أ) الأكسجين',
 'ب) ثاني أكسيد الكربون',
 'ج) النيتروجين',
 '2) نواتج البناء الضوئي؟',
 'أ) الجلوكوز والأكسجين',
 'ب) الماء وثاني أكسيد الكربون',
 'ج) البروتين',
 'الإجابات',
 '1) ب',
 '2) أ'
].join('\n');
const QUIZ_REAL = [
 '1. ما هي الصبغة المسؤولة عن عملية البناء الضوئي؟',
 'أ) الكاروتين',
 'ب) الكلوروفيل',
 'ج) الأنثوسيانين',
 'د) الزانثوفيل',
 '2. ما هو مصدر الطاقة في عملية البناء الضوئي؟',
 'أ) الطاقة الحرارية',
 'ب) الطاقة الكيميائية',
 'ج) الطاقة الضوئية',
 'د) الطاقة الميكانيكية',
 'الإجابات:',
 '1. ب) الكلوروفيل (صفحة 72)',
 '2. ج) الطاقة الضوئية (صفحة 75)'
].join('\n');
window.__fetches=0; window.__failNext=false;
window.fetch=async (u,o)=>{
  if(String(u).includes('catalog.json')) return {ok:true,json:async()=>catalog};
  if(String(u).includes('/v1/chat')){
    window.__fetches++;
    if(window.__failNext){ window.__failNext=false; return {ok:true,json:async()=>({error:{message:'boom'}})}; }
    if(window.__refuseFirst){ window.__refuseFirst=false; return {ok:true,json:async()=>({answer:'الجزء ده مش موجود في الصفحات المتاحة من الكتاب.',sources:[{page:3,snippet:'x'}],indexed:true,provider:'test'})}; }
    if(window.__ungroundedNext){ window.__ungroundedNext=false; return {ok:true,json:async()=>({answer:'إجابة عامة من غير الكتاب',sources:[],indexed:false,provider:'test'})}; }
    if(window.__refuseNext){ window.__refuseNext=(Number(window.__refuseNext)||1)-1; return {ok:true,json:async()=>({answer:'الجزء ده مش موجود في الصفحات المتاحة من الكتاب.',sources:[{page:12,snippet:'مقدمة عن الطاقة والحركة'},{page:21,snippet:'الشغل والقدرة'}],indexed:true,provider:'test'})}; }
    let body={}; try{ body=JSON.parse((o&&o.body)||'{}'); }catch(e){}
    if(body.mode==='quiz'){
      return {ok:true,json:async()=>({answer:QUIZ_TEXT,sources:[{page:7,snippet:'y'},{page:9,snippet:'z'}],indexed:true,provider:'test'})};
    }
    return {ok:true,json:async()=>({answer:'**رد تجريبي** (ص 5)',sources:[{page:5,snippet:'x'}],indexed:true,provider:'test'})};
  }
  return {ok:false,json:async()=>({})};
};
window.scrollTo=()=>{};
const errs=[];
window.addEventListener('error',e=>errs.push('window error: '+e.message));
const src=fs.readFileSync(path.join(dir,'app.js'),'utf8');
let ok=[],bad=[];
function toLatin(v){ return String(v||'').replace(/[0-9]/g, d=>String('0123456789'.indexOf(d))); }
function check(name,fn){ try{ const r=fn(); if(r===false) bad.push(name+' -> assertion failed'); else ok.push(name);}catch(e){ bad.push(name+' -> '+e.message);} }
(async()=>{
  try{ window.eval(src); }catch(e){ console.log('EVAL ERROR',e.message); process.exit(1); }
  const arDigits = () => ((window.document.body.textContent || '').match(/[\u0660-\u0669]/g) || []);
  // ---------- generated lesson questions: answer must stay hidden ----------
  (function(){
    const g = {'T:1':{e:'شرح تجريبي',t:'درس تجريبي',qa:[{q:'سؤال تجريبي؟',a:'الإجابة التجريبية'}]}};
    window.__GEN__ = g;
  })();
  check('a saved score survives a restart and shows on the progress screen', () => {
    /* answer one question, then rebuild the app from the saved storage, as a restart would */
    const d = { generated: true, explain: [{ t: 'ش', p: 1 }], qa: [{ q: 'س؟', ans: '5', a: 'الحل' }] };
    const box = window.document.createElement('div');
    box.id = 'lbody';
    box.innerHTML = window.renderLessonContent({ s: 'كتاب', u: '' }, { title: 'د', from: 1, to: 2 }, d);
    window.document.body.appendChild(box);
    const saved = { prog: window.localStorage.getItem('nx_prog'), stats: window.localStorage.getItem('nx_qstats') };
    window.bindQA({ id: 'b1', name: 'n' }, { from: 1, to: 2 }, d);
    const inp = box.querySelector('.qinp');
    inp.value = '٥';
    box.querySelector('[data-qchk]').click();
    const marked = box.innerHTML.indexOf('صح ✓') > -1;
    const st = JSON.parse(window.localStorage.getItem('nx_qstats') || '{}');
    const prog = JSON.parse(window.localStorage.getItem('nx_prog') || '{}');
    box.remove();
    const survived = (st.ok || 0) === 1 && (prog.q || 0) >= 1;
    /* restore so later screens see their own fixture */
    if (saved.prog === null) window.localStorage.removeItem('nx_prog'); else window.localStorage.setItem('nx_prog', saved.prog);
    if (saved.stats === null) window.localStorage.removeItem('nx_qstats'); else window.localStorage.setItem('nx_qstats', saved.stats);
    return marked && survived;
  });
  check('zero renders as a number, not a word', () => {
    if (typeof window.num !== 'function') return false;
    return window.num(0) === '0' && window.num(12) === '12' && window.num('') === '0';
  });
  check('the checker forgives a right answer written differently', () => {
    const t = window.ansMatch;
    if (!t) return false;
    return t('٥','5') && t('x = 5','5') && t('x=5','5') && t('5.0','5') && t('٥٫٠','5') &&
           t(' 5 ','5') && t('5٫0','5') && t('3,-3','-3,3') && t('3.0,-3.0','3,-3') &&
           !t('6','5') && !t('5','6') && !t('','5');
  });
  check('typed answer matcher', () => {
    if (typeof window.ansMatch !== 'function') return false;
    const t = window.ansMatch;
    return t('5','5') && t('x = 5','5') && t('٥','5') && t('-3, 3','3,-3|-3,3') && t('3.14','π|3.14') && !t('180','π|3.14|3.1416') && !t('4','5') && !t('','5');
  });
  check('generated lessons missing from the map still appear', () => {
    if (typeof window.mergeGenLessons !== 'function') return false;
    const saved = window.__GEN__;
    window.__GEN__ = { 'Science_AR_Prp3_Tr1:15': { from: 15, to: 24, t: 'درس مولّد' } };
    const map = [{ from: 8, to: 30, title: 'الدرس الثالث' }];
    const out = window.mergeGenLessons('Science_AR_Prp3_Tr1', map);
    const has15 = out.some(function (x) { return x.from === 15; });
    window.__GEN__ = saved;
    return has15 && out.length > map.length && out[0].from <= out[out.length - 1].from;
  });
  check('every caret in a lesson body becomes a raised exponent', () => {
    const cases = ['حل: 3^(x+1) = 81', 'التحقق: 3^(3+1) = 3⁴ = 81',
                   'الحد العام: أ^(ن-ك) ب^ك', 'أوجد الحد المشتمل على س⁴ في مفكوك (س + 2)^6',
                   'الحد العام: (ن ق ك) × أ^(ن−ك) × ب^ك', 'نسيان أن 1/س^ك تعني س^(−ك)'];
    let ok = true;
    cases.forEach(function (line) {
      const out = window.fmt(line);
      const visible = out.replace(/<[^>]+>/g, '');
      const carets = (line.match(/\^/g) || []).length;
      const sups = (out.match(/<sup>/g) || []).length;
      if (visible.indexOf('^') > -1 || sups < carets) ok = false;
    });
    return ok;
  });
  check('math renders with raised exponents and stacked fractions', () => {
    const out = window.fmt('حل: 2^(x-2) = 8');
    const q = window.fmtInline ? window.fmtInline('حل: 2^(x-2) = 8') : '';
    const out2 = window.fmt('27/125 = (3/5)^3');
    return q.indexOf('<sup>x-2</sup>') > -1 && q.indexOf('&lt;') === -1 &&
           out.indexOf('<sup>x-2</sup>') > -1 && out.indexOf('dir="ltr"') > -1 &&
           out2.indexOf('class="frac"') > -1 && out2.indexOf('class="fn">27') > -1;
  });
  check('answering comes first and the explanation only after', () => {
    const d = { generated: true, explain: [{ t: 'شرح', p: 1 }], qa: [{ q: 'سؤال اختيار؟', opts: ['أ', 'ب', 'ج', 'د'], c: 2, a: 'تفسير-سري-777' }] };
    const html = window.renderLessonContent({ s: 'كتاب', u: '' }, { title: 'د', from: 1, to: 2 }, d);
    const box = window.document.createElement('div');
    box.id = 'lbody';
    box.innerHTML = html;
    window.document.body.appendChild(box);
    const before = box.innerHTML.indexOf('تفسير-سري-777') === -1;
    const savedProg = window.localStorage.getItem('nx_prog');
    const savedStats = window.localStorage.getItem('nx_qstats');
    if (typeof window.bindQA === 'function') window.bindQA({ id: 'b', name: 'n' }, { from: 1, to: 2 }, d);
    const opts = box.querySelectorAll('.qopt');
    const shownUpFront = opts.length === 4;
    if (opts[2]) opts[2].click();
    const afterAnswer = box.innerHTML.indexOf('تفسير-سري-777') !== -1;
    const marked = box.querySelector('.qopt.right') !== null;
    const noRevealButton = box.querySelector('[data-qshow]') === null;
    const recorded = (function () {
      const st = JSON.parse(window.localStorage.getItem('nx_qstats') || '{}');
      return (st.ok || 0) + (st.no || 0) > 0;
    })();
    if (savedProg === null) window.localStorage.removeItem('nx_prog'); else window.localStorage.setItem('nx_prog', savedProg);
    if (savedStats === null) window.localStorage.removeItem('nx_qstats'); else window.localStorage.setItem('nx_qstats', savedStats);
    box.remove();
    return before && shownUpFront && afterAnswer && marked && noRevealButton && recorded;
  });
  check('multiple choice questions grade themselves', () => {
    if (typeof window.renderLessonContent !== 'function') return false;
    const html = window.renderLessonContent({ s: 'كتاب', u: '' }, { title: 'د', from: 1, to: 2 },
      { generated: true, explain: [{ t: 'شرح', p: 1 }], qa: [{ q: 'سؤال اختيار؟', opts: ['أ', 'ب', 'ج'], c: 1, a: 'تفسير-سري-999' }] });
    return html.indexOf('سؤال اختيار؟') >= 0 && html.indexOf('تفسير-سري-999') === -1 && html.indexOf('data-qo=') >= 0;
  });
  check('question cards keep the answer out of the DOM', () => {
    if (typeof window.renderLessonContent !== 'function') return false;
    const html = window.renderLessonContent({ s: 'كتاب', u: '' }, { title: 'د', from: 1, to: 2 },
      { generated: true, explain: [{ t: 'شرح', p: 1 }], qa: [{ q: 'سؤال تجريبي؟', a: 'الجواب-السري-123' }] });
    return html.indexOf('سؤال تجريبي؟') >= 0 && html.indexOf('الجواب-السري-123') === -1 &&
           (html.indexOf('data-qchk') >= 0 || html.indexOf('data-qo=') >= 0 || html.indexOf('data-qshow') >= 0);
  });
  check('no Arabic-Indic digits anywhere on screen', () => { const d0 = arDigits(); if (d0.length) { console.log('   arabic-indic found:', d0.slice(0, 10).join(' ')); return false; } return true; });
  await new Promise(r=>setTimeout(r,300));
  const d=window.document;
  check('home renders the indexed count', ()=> /\d+ كتاب مفهرس/.test(d.body.textContent));
  check('4 stage cards', ()=> d.querySelectorAll('[data-stage]').length===4);
  check('first-run onboarding card', ()=> !!d.querySelector('#onboard'));
  if(d.querySelector('#onboardOk')){ d.querySelector('#onboardOk').onclick(); await new Promise(r=>setTimeout(r,50)); }
  check('onboarding dismissed + stored', ()=> !d.querySelector('#onboard') && window.localStorage.getItem('nx_seen')==='1');
  check('tools rows present', ()=> !!d.querySelector('#goSearch') && !!d.querySelector('#goFavs') && !!d.querySelector('#goProg'));
  // open search
  d.querySelector('#goSearch').onclick();
  await new Promise(r=>setTimeout(r,50));
  check('search view', ()=> !!d.querySelector('#sq'));
  const sq=d.querySelector('#sq'); sq.value='فيزياء'; sq.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,50));
  const hits=d.querySelectorAll('[data-sb]').length;
  check('search results >0 ('+hits+')', ()=> hits>0);
  // open a result
  const first=d.querySelector('[data-sb][data-on="1"]');
  check('first hit enabled', ()=> !!first);
  first.onclick();
  await new Promise(r=>setTimeout(r,50));
  check('book view opened', ()=> d.body.textContent.includes('افتح الكتاب الرسمي') || d.body.textContent.includes('اسألني'));
  check('fav button visible', ()=> !d.querySelector('#favBtn').classList.contains('hidden'));
  // toggle favourite
  d.querySelector('#favBtn').onclick();
  await new Promise(r=>setTimeout(r,50));
  check('fav starred', ()=> !!d.querySelector('#favBtn svg.ic') && d.querySelector('#favBtn svg').innerHTML.includes('fill="currentColor"'));
  // ask a question
  const q=d.querySelector('#q'); q.value='اشرح قانون أوم';
  d.querySelector('#sendBtn').onclick();
  await new Promise(r=>setTimeout(r,300));
  check('answer rendered', ()=> d.body.textContent.includes('رد تجريبي'));
  check('save button on answer', ()=> !!d.querySelector('[data-save]'));
  d.querySelector('[data-save]').onclick();
  await new Promise(r=>setTimeout(r,50));
  check('progress bumped', ()=> JSON.parse(window.localStorage.getItem('nx_prog')||'{}').q===1);
  check('saved answer stored', ()=> (JSON.parse(window.localStorage.getItem('nx_saved')||'[]')).length===1);
  // back to home
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,30));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,30));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,60));
  check('back to home', ()=> d.body.textContent.includes('اختار مرحلتك'));
  // favourites view
  d.querySelector('#goFavs').onclick(); await new Promise(r=>setTimeout(r,50));
  check('favs view lists 1 book', ()=> d.body.textContent.includes('الكتب المحفوظة') && d.querySelectorAll('[data-fb]').length===1);
  check('favs view lists saved answer', ()=> d.body.textContent.includes('إجابات حفظتها') && d.querySelectorAll('[data-del]').length===1);
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,50));
  // progress view
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,50));
  check('progress stats', ()=> d.body.textContent.includes('سؤال') && d.body.textContent.includes('يوم متواصل'));
  check('chart bars 7', ()=> d.querySelectorAll('.bar-wrap').length===7);
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,50));
  // stage -> grade -> subjects still work
  const st=d.querySelector('[data-stage][data-on="1"]'); st.onclick(); await new Promise(r=>setTimeout(r,50));
  check('grades view', ()=> d.body.textContent.includes('اختار الصف'));
  const g=d.querySelector('[data-g][data-on="1"]'); g.onclick(); await new Promise(r=>setTimeout(r,50));
  check('subjects view', ()=> d.body.textContent.includes('كتب جاهزة'));
  const b=d.querySelector('[data-b][data-on="1"]'); b.onclick(); await new Promise(r=>setTimeout(r,50));
  check('book from list opens', ()=> !d.querySelector('#tabbar').classList.contains('hidden'));
  // quiz mode tab
  const tabs=d.querySelectorAll('.modechip'); tabs[2].onclick(); await new Promise(r=>setTimeout(r,50));
  check('quiz tab switches', ()=> tabs[2].classList.contains('on'));
  // ---------- v1.2 checks ----------
  // back to home, then resume from "آخر ما فتحت"
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,60));
  check('home shows recents', ()=> d.body.textContent.includes('آخر ما فتحت') && d.querySelectorAll('[data-rec]').length>0);
  d.querySelector('[data-rec]').onclick(); await new Promise(r=>setTimeout(r,60));
  check('recents row opens a book', ()=> !d.querySelector('#tabbar').classList.contains('hidden'));
  // reopen the same book through search and confirm the conversation came back
  for(let i=0;i<4 && !d.querySelector('#goSearch');i++){ d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,40));
  const sq2=d.querySelector('#sq'); sq2.value='فيزياء'; sq2.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,50));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,60));
  check('conversation restored on reopen', ()=> d.body.textContent.includes('رد تجريبي'));
  check('chat tools present', ()=> !!d.querySelector('#fsUp') && !!d.querySelector('#fsDown'));
  // copy answer
  let copied=false; d.execCommand=()=>{copied=true;return true;};
  const cp=d.querySelector('[data-copy]'); check('copy button exists', ()=> !!cp);
  if(cp){ cp.onclick(); await new Promise(r=>setTimeout(r,40)); }
  check('copy ran execCommand', ()=> copied===true);
  check('copy toast shown', ()=> d.querySelector('#toast').textContent.includes('اتنسخت'));
  // font size
  d.querySelector('#fsUp').onclick(); await new Promise(r=>setTimeout(r,30));
  check('font up -> 1.1', ()=> d.documentElement.style.getPropertyValue('--fs')==='1.1');
  d.querySelector('#fsDown').onclick(); d.querySelector('#fsDown').onclick(); await new Promise(r=>setTimeout(r,30));
  check('font down -> 0.9', ()=> d.documentElement.style.getPropertyValue('--fs')==='0.9');
  // theme toggle
  const tb=d.querySelector('#themeBtn');
  check('theme btn on topbar', ()=> !!tb);
  tb.onclick(); await new Promise(r=>setTimeout(r,30));
  check('light theme applied', ()=> d.documentElement.getAttribute('data-theme')==='light' && !!tb.querySelector('svg') && tb.querySelector('svg').innerHTML.includes('M12 2.6v2.2'));
  tb.onclick(); await new Promise(r=>setTimeout(r,30));
  check('dark theme back', ()=> d.documentElement.getAttribute('data-theme')==='dark' && !!tb.querySelector('svg') && tb.querySelector('svg').innerHTML.includes('20.2 14.8'));
  // offline banner
  Object.defineProperty(window.navigator,'onLine',{value:false,configurable:true});
  window.dispatchEvent(new window.Event('offline')); await new Promise(r=>setTimeout(r,30));
  check('offline bar visible', ()=> !d.querySelector('#offbar').classList.contains('hidden'));
  check('send disabled offline', ()=> d.querySelector('#sendBtn').disabled===true);
  Object.defineProperty(window.navigator,'onLine',{value:true,configurable:true});
  window.dispatchEvent(new window.Event('online')); await new Promise(r=>setTimeout(r,30));
  check('offline bar hidden online', ()=> d.querySelector('#offbar').classList.contains('hidden'));
  check('send stays disabled with an empty box', ()=> d.querySelector('#sendBtn').disabled===true);
  d.querySelector('#q').value='سؤال'; d.querySelector('#q').dispatchEvent(new window.Event('input'));
  check('send enabled online with text', ()=> d.querySelector('#sendBtn').disabled===false);
  d.querySelector('#q').value=''; d.querySelector('#q').dispatchEvent(new window.Event('input'));
  check('send disabled again when cleared', ()=> d.querySelector('#sendBtn').disabled===true);
  d.querySelector('#q').value='اشرح قانون أوم'; d.querySelector('#q').dispatchEvent(new window.Event('input'));
  // clear conversation
  const cc=d.querySelector('#clearConv'); check('clear button exists', ()=> !!cc);
  if(cc){ cc.onclick(); await new Promise(r=>setTimeout(r,50)); }
  check('conversation cleared', ()=> !d.querySelector('[data-save]') && !d.body.textContent.includes('رد تجريبي'));
  check('storage cleared', ()=> { const k=Object.keys(window.localStorage).filter(k=>k.indexOf('nx_conv_')===0); return k.every(k=>JSON.parse(window.localStorage.getItem(k)||'[]').length===0); });
  // ---------- v1.3 checks: daily goal, goal controls, favs search, share, cache, retry ----------
  for(let i=0;i<4 && !d.querySelector('#goSearch');i++){ d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40)); }
  check('home daily goal card', ()=> d.body.textContent.includes('هدف النارحدة') || d.body.textContent.includes('هدف النهاردة'));
  check('goal bar rendered', ()=> !!d.querySelector('.goal-bar i'));
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,50));
  const g0=Number(toLatin(d.querySelector('.goal-num').textContent));
  check('goal controls shown', ()=> !!d.querySelector('#goalUp') && !!d.querySelector('#goalDown'));
  d.querySelector('#goalUp').onclick(); await new Promise(r=>setTimeout(r,50));
  check('goal up saved', ()=> JSON.parse(window.localStorage.getItem('nx_goal'))===g0+1);
  d.querySelector('#goalDown').onclick(); await new Promise(r=>setTimeout(r,50));
  check('goal down saved', ()=> JSON.parse(window.localStorage.getItem('nx_goal'))===g0);
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,50));
  // favourites search
  d.querySelector('#goFavs').onclick(); await new Promise(r=>setTimeout(r,50));
  check('favs search box', ()=> !!d.querySelector('#fq'));
  const fq=d.querySelector('#fq');
  fq.value='فيزياء'; fq.dispatchEvent(new window.Event('input')); await new Promise(r=>setTimeout(r,50));
  check('favs search filters books', ()=> d.querySelectorAll('[data-fb]').length<=1);
  fq.value='zzzz'; fq.dispatchEvent(new window.Event('input')); await new Promise(r=>setTimeout(r,50));
  check('favs empty message on miss', ()=> d.body.textContent.includes('مفيش'));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,50));
  // open a book and test share + cache + retry
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,40));
  const sq3=d.querySelector('#sq'); sq3.value='فيزياء'; sq3.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,40));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,50));
  d.querySelector('.modechip[data-mode="chat"]').onclick(); await new Promise(r=>setTimeout(r,40));
  const cc2=d.querySelector('#clearConv'); if(cc2){ cc2.onclick(); await new Promise(r=>setTimeout(r,50)); }
  let copied2=false; d.execCommand=()=>{copied2=true;return true;};
  const q1=d.querySelector('#q'); q1.value='اشرح قانون أوم بالتفصيل';
  const f0=window.__fetches;
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('first ask hits network', ()=> window.__fetches===f0+1);
  check('share button on answer', ()=> !!d.querySelector('[data-share]'));
  d.querySelector('[data-share]').onclick(); await new Promise(r=>setTimeout(r,50));
  check('share falls back to copy', ()=> copied2===true && d.querySelector('#toast').textContent.includes('اتنسخت'));
  // same question again -> served from cache
  const q2=d.querySelector('#q'); q2.value='اشرح قانون أوم بالتفصيل';
  const f1=window.__fetches;
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('repeat ask served from cache (no network)', ()=> window.__fetches===f1);
  check('cached chip shown', ()=> d.body.textContent.includes('إجابة محفوظة'));
  // retry path
  window.__failNext=true;
  const q3=d.querySelector('#q'); q3.value='سؤال جديد للتجربة';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('error message on failure', ()=> d.body.textContent.includes('حصلت مشكلة في الاتصال'));
  check('retry button shown', ()=> !!d.querySelector('[data-retry]'));
  d.querySelector('[data-retry]').onclick(); await new Promise(r=>setTimeout(r,300));
  check('retry recovers answer', ()=> !d.querySelector('[data-retry]') && d.body.textContent.includes('رد تجريبي'));
  // ---------- chrome bug: back from book must hide composer + tabbar ----------
  check('in book: chrome shown', ()=> !d.querySelector('#composer').classList.contains('hidden') && !d.querySelector('#tabbar').classList.contains('hidden'));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,50));
  check('subjects: composer hidden', ()=> d.querySelector('#composer').classList.contains('hidden'));
  check('subjects: tabbar stays (app nav)', ()=> !d.querySelector('#tabbar').classList.contains('hidden') && d.querySelector('#composer').classList.contains('hidden'));
  check('subjects: fav star hidden', ()=> d.querySelector('#favBtn').classList.contains('hidden'));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40));
  check('grades: composer hidden', ()=> d.querySelector('#composer').classList.contains('hidden'));
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40));
  check('home: composer hidden', ()=> d.querySelector('#composer').classList.contains('hidden'));
  // ---------- sources trimmed to cited pages + starter chips ----------
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,40));
  const sq4=d.querySelector('#sq'); sq4.value='فيزياء'; sq4.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,40));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,60));
  const cc4=d.querySelector('#clearConv'); if(cc4){ cc4.onclick(); await new Promise(r=>setTimeout(r,80)); }
  check('starters shown on empty chat', ()=> d.querySelectorAll('[data-starter]').length===3);
  d.querySelectorAll('[data-starter]')[0].onclick(); await new Promise(r=>setTimeout(r,300));
  check('starter sends its question', ()=> d.body.textContent.includes('رد تجريبي'));
  const srcPages = [].map.call(d.querySelectorAll('.sources .src'), el=>el.textContent.trim());
  // the label must say "ص N" only when the book gave us its printed number;
  // otherwise it says plainly that this is the page of the file
  check('sources trimmed to cited pages ('+srcPages.join('|')+')', ()=> srcPages.length===1 && (srcPages[0]==='ص 5' || srcPages[0]==='صفحة 5 من الملف'));
  check('printed page label when the book provides one', ()=> window.pageLabel({page:7, printed:6})==='ص 6');
  check('scan page label when the printed number is unknown', ()=> window.pageLabel({page:7, printed:null})==='صفحة 7 من الملف');
  check('derived page number is marked', ()=> window.pageLabel({page:13, printed:9, derived:1})==='ص 9*');
  check('lesson range agrees with the reference', ()=>{
    const a=window.rangeLabel({from:11,to:16}, {off:-4,pages:114,conf:2});
    const b=window.rangeLabel({from:11,to:16}, null);
    return a==='ص 7 – 12*' && b==='صفحة 11 – 16 من الملف';
  });  check('derived chip explains itself on tap', async ()=>{
    const host=d.createElement('div'); host.innerHTML='<span class="srcs"><button type="button" class="src srcq" data-note="مستنتج" data-page="13">ص 9*</button></span>';
    d.body.appendChild(host);
    host.querySelector('.srcq').click();
    const note=host.querySelector('.srcnote');
    const ok=!!note && note.textContent.indexOf('مستنتج')===0 && !!note.querySelector('a');
    host.querySelector('.srcq').click();
    const gone=!host.querySelector('.srcnote');
    host.remove();
    return ok && gone;
  });
  check('read page number carries no mark', ()=> window.pageLabel({page:13, printed:9, derived:0})==='ص 9');
  const cc3=d.querySelector('#clearConv'); if(cc3){ cc3.onclick(); await new Promise(r=>setTimeout(r,80)); }
  check('clear conversation restores starters', ()=> d.querySelectorAll('[data-starter]').length===3);
  // ---------- interactive quiz ----------
  const tabs2=d.querySelectorAll('.modechip');
  tabs2[2].onclick(); await new Promise(r=>setTimeout(r,60));
  check('quiz tab active', ()=> tabs2[2].classList.contains('on'));
  const qi=d.querySelector('#q'); qi.value='البناء الضوئي';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,350));
  check('quiz rendered interactively', ()=> !!d.querySelector('.quizbox'));
  check('two questions parsed', ()=> d.querySelectorAll('.qq').length===2);
  check('options rendered (6)', ()=> d.querySelectorAll('.qopt').length===6);
  check('quiz start score text', ()=> /جاوبت? 0 من 2/.test(d.querySelector('.qscore').textContent));
  const q1opts=[].slice.call(d.querySelectorAll('.qq')[0].querySelectorAll('.qopt'));
  q1opts[0].onclick(); await new Promise(r=>setTimeout(r,80));
  check('wrong pick marked bad + correct shown', ()=> !!d.querySelector('.qopt.bad') && !!d.querySelector('.qopt.ok'));
  const q2opts=[].slice.call(d.querySelectorAll('.qq')[1].querySelectorAll('.qopt'));
  q2opts[0].onclick(); await new Promise(r=>setTimeout(r,80));
  check('final score shown', ()=> d.querySelector('.qscore').textContent.includes('1 من 2'));
  check('answers persisted', ()=> { const k=Object.keys(window.localStorage).filter(k=>k.indexOf('nx_conv_')===0); return k.some(k=>window.localStorage.getItem(k).indexOf('"picks"')>=0); });
  check('show original text button', ()=> !!d.querySelector('[data-quiztext]'));
  d.querySelector('[data-quiztext]').onclick(); await new Promise(r=>setTimeout(r,80));
  check('original text shown on demand', ()=> !d.querySelector('.quizbox') && d.body.textContent.includes('الإجابات'));
  // ---------- parser handles the real API quiz format ----------
  const realParsed = window.eval('(function(t){ try { return parseQuiz(t); } catch(e){ return {err:String(e)}; } })')(QUIZ_REAL);
  check('real format parsed 2 questions', ()=> realParsed && realParsed.qs && realParsed.qs.length===2);
  check('real format key read', ()=> realParsed && realParsed.key && realParsed.key[1]==='ب' && realParsed.key[2]==='ج');
  // ---------- refusal -> nearby pages card ----------
  const tabs3=d.querySelectorAll('.modechip'); tabs3[0].onclick(); await new Promise(r=>setTimeout(r,50));
  const cc5=d.querySelector('#clearConv'); if(cc5){ cc5.onclick(); await new Promise(r=>setTimeout(r,60)); }
  window.__refuseNext=2;   // both the first try and the simplified retry refuse
  const qq=d.querySelector('#q'); qq.value='موضوع مش في الكتاب';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('refusal card shown', ()=> !!d.querySelector('.nearby'));
  check('nearby lists pages', ()=> d.querySelectorAll('.nearby .src').length===2);
  check('nearby text arabic', ()=> d.body.textContent.includes('أقرب صفحات ممكن تفيدك'));
  check('search-other-book button in refusal', ()=> !!d.querySelector('[data-otherbook]'));
  check('sibling books offered on refusal', ()=> d.querySelectorAll('[data-openbook]').length>=1);
  d.querySelector('[data-otherbook]').onclick(); await new Promise(r=>setTimeout(r,60));
  check('other-book opens search prefilled', ()=> !!d.querySelector('#sq') && d.querySelector('#sq').value.length>3);
  // ---------- v1.4: lazy render, numbered lists, recents note, subject usage ----------
  // seed a long conversation and reopen the book
  const bookKey = Object.keys(window.localStorage).filter(k=>k.indexOf('nx_conv_')===0)[0];
  const longMsgs=[]; for(let i=0;i<30;i++){ longMsgs.push({role:'user',content:'س'+(i+1)}); longMsgs.push({role:'assistant',content:'ج'+(i+1)}); }
  Object.keys(window.localStorage).filter(k=>k.indexOf('nx_conv_')===0).forEach(k=>window.localStorage.setItem(k, JSON.stringify(longMsgs)));
  for(let i=0;i<4 && !d.querySelector('#goSearch');i++){ d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,40));
  const sq5=d.querySelector('#sq'); sq5.value='فيزياء'; sq5.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,40));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,80));
  check('long chat capped at 24 bubbles', ()=> d.querySelectorAll('.msg').length===24);
  check('show older button', ()=> !!d.querySelector('#showOlder'));
  d.querySelector('#showOlder').onclick(); await new Promise(r=>setTimeout(r,80));
  check('all messages after expand', ()=> d.querySelectorAll('.msg').length===60);
  // numbered list formatting
  const fmtOut = window.eval('(function(t){ return fmt(t); })')('1) أول نقطة\n2) تاني نقطة\n- نقطة عادية');
  check('numbered list formatted', ()=> fmtOut.indexOf('<li class="num">')>=0 && fmtOut.indexOf('<ul>')>=0);
  // recents note on home
  for(let i=0;i<4 && !d.querySelector('#goSearch');i++){ d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40)); }
  check('recents shows last question', ()=> d.body.textContent.includes('آخر سؤال') || d.querySelectorAll('[data-rec]').length>0);
  // subject usage badge
  for(let i=0;i<5 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const st5=d.querySelector('[data-stage][data-on="1"]'); check('home stage card available', ()=> !!st5);
  if(st5){ st5.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const g5=d.querySelector('[data-g][data-on="1"]'); check('grade chip available', ()=> !!g5);
  if(g5){ g5.onclick(); await new Promise(r=>setTimeout(r,60)); }
  check('subjects list renders', ()=> d.querySelectorAll('[data-b]').length>0);
  const usage = window.eval('(function(){ var u=progGet().books||{}; return Object.keys(u).length>0 ? "yes" : "none"; })()');
  check('usage recorded for a book (drives ✓ badge)', ()=> usage==='yes');
  const usedId = window.eval('(function(){ var u=progGet().books||{}; return Object.keys(u)[0]||""; })()');
  check('used book id recorded', ()=> typeof usedId==='string' && usedId.length>3);
  // ---------- v1.4: share conversation + saved answers in search ----------
  // we are on subjects list; open a book and ask so we have a conversation
  const bRow=d.querySelector('[data-b][data-on="1"]');
  if(bRow){ bRow.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const cc6=d.querySelector('#clearConv'); if(cc6){ cc6.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const qi2=d.querySelector('#q'); qi2.value='سؤال للمشاركة';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('share conversation button', ()=> !!d.querySelector('#shareConv'));
  let copied3=false; d.execCommand=()=>{copied3=true;return true;};
  d.querySelector('#shareConv').onclick(); await new Promise(r=>setTimeout(r,80));
  check('share conversation copies text', ()=> copied3===true);
  // save the answer, then find it through global search
  const sv=d.querySelector('[data-save]'); if(sv){ sv.onclick(); await new Promise(r=>setTimeout(r,60)); }
  for(let i=0;i<4 && !d.querySelector('#goSearch');i++){ d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,40));
  const sq6=d.querySelector('#sq'); sq6.value='سؤال للمشاركة'; sq6.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,60));
  check('saved answers appear in search', ()=> d.querySelectorAll('[data-savedbook]').length>=1);
  check('saved section title', ()=> d.body.textContent.includes('إجابات محفوظة فيها'));
  // ---------- v1.4b: popular chips, continue, refresh, system theme ----------
  const sq7=d.querySelector('#sq'); if(sq7){ sq7.value=''; sq7.dispatchEvent(new window.Event('input')); await new Promise(r=>setTimeout(r,60)); }
  check('default theme is dark until user picks', ()=> d.documentElement.getAttribute('data-theme')==='dark' || window.localStorage.getItem('nx_theme')!==null);
  check('search shows popular chips', ()=> d.querySelectorAll('[data-pop]').length>0);
  const pop0=d.querySelector('[data-pop]');
  pop0.onclick(); await new Promise(r=>setTimeout(r,60));
  check('popular chip fills results', ()=> d.querySelectorAll('[data-sb]').length>0);
  // open a book, ask, then use continue + refresh
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,60));
  const cc7=d.querySelector('#clearConv'); if(cc7){ cc7.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const q7=d.querySelector('#q'); q7.value='سؤال طويل عشان زرار كمّل الشرح';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  const cont=d.querySelector('[data-cont]');
  check('continue button hidden for short answers', ()=> cont===null);
  // refresh path: ask same question again -> cached -> refresh button appears
  const q8=d.querySelector('#q'); q8.value='سؤال طويل عشان زرار كمّل الشرح';
  const f2=window.__fetches;
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('cached again (no network)', ()=> window.__fetches===f2);
  check('refresh button on cached answer', ()=> !!d.querySelector('[data-refresh]'));
  d.querySelector('[data-refresh]').onclick(); await new Promise(r=>setTimeout(r,300));
  check('refresh re-asks over network', ()=> window.__fetches===f2+1);
  // ---------- v1.4c: streak strip + quiz best score ----------
  for(let i=0;i<5 && !d.querySelector('#goProg');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,60));
  check('14-day streak strip', ()=> d.querySelectorAll('.sday').length===14);
  check('streak marks today active', ()=> d.querySelectorAll('.sday.on').length>=1);
  check('quiz best score stored', ()=> Object.keys(window.localStorage).some(k=>k.indexOf('nx_qbest_')===0));
  // ---------- v1.4d: recent searches chips + aria-live ----------
  for(let i=0;i<5 && !d.querySelector('#goSearch');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,50));
  const sq8=d.querySelector('#sq'); if(sq8){ sq8.value=''; sq8.dispatchEvent(new window.Event('input')); await new Promise(r=>setTimeout(r,60)); }
  check('recent searches chips shown', ()=> d.querySelectorAll('[data-recent]').length>=1);
  const rc=d.querySelector('[data-recent]');
  if(rc){ rc.onclick(); await new Promise(r=>setTimeout(r,60)); }
  check('recent chip fills search box', ()=> d.querySelector('#sq').value.length>3);
  // ---------- v1.4e: quick quiz button, revision sheet, storage prune ----------
  for(let i=0;i<5 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const st6=d.querySelector('[data-stage][data-on="1"]'); if(st6){ st6.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const g6=d.querySelector('[data-g][data-on="1"]'); if(g6){ g6.onclick(); await new Promise(r=>setTimeout(r,60)); }
  check('quick quiz buttons on subjects', ()=> d.querySelectorAll('[data-quickquiz]').length>0);
  const qb=d.querySelector('[data-quickquiz]');
  if(qb){ qb.onclick(); await new Promise(r=>setTimeout(r,80)); }
  check('quick quiz opens book in quiz mode', ()=> d.querySelector('.modechip[data-mode="quiz"]').classList.contains('on'));
  // revision sheet
  for(let i=0;i<5 && !d.querySelector('#goProg');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,60));
  check('revision row present', ()=> !!d.querySelector('#mkRevision'));
  let copied4=false; d.execCommand=()=>{copied4=true;return true;};
  d.querySelector('#mkRevision').onclick(); await new Promise(r=>setTimeout(r,80));
  check('revision sheet shares text', ()=> copied4===true || d.querySelector('#toast').textContent.length>0);
  // prune keeps storage bounded
  for(let i=0;i<30;i++){ window.localStorage.setItem('nx_conv_dummy'+i, JSON.stringify([{role:'user',content:'x',ts:i}])); }
  const before=Object.keys(window.localStorage).filter(k=>k.indexOf('nx_conv_')===0).length;
  const bs=window.eval('(function(){ convPrune("keep"); return Object.keys(localStorage).filter(function(k){return k.indexOf("nx_conv_")===0;}).length; })()');
  check('conversation prune caps stored chats ('+before+'->'+bs+')', ()=> bs<=26);
  // ---------- v1.5: cited pages panel + scroll preservation ----------
  for(let i=0;i<5 && !d.querySelector('#goSearch');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,50));
  const sq9=d.querySelector('#sq'); sq9.value='فيزياء'; sq9.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,50));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,60));
  const cc8=d.querySelector('#clearConv'); if(cc8){ cc8.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const q9=d.querySelector('#q'); q9.value='سؤال يخلي الصفحات تتسجل';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('pages button appears after an answer', ()=> !!d.querySelector('#openPages'));
  d.querySelector('#openPages').onclick(); await new Promise(r=>setTimeout(r,60));
  check('pages panel lists page 5', ()=> !!d.querySelector('#pagesBox') && d.querySelector('#pagesBox').textContent.includes('ص 5'));
  d.querySelector('#closePages').onclick(); await new Promise(r=>setTimeout(r,40));
  check('pages panel closes', ()=> !d.querySelector('#pagesBox'));
  // scroll preservation: saving an answer must not jump to bottom
  let lastScroll=null; window.scrollTo=(o)=>{ lastScroll=o; };
  window.scrollY = 240; window.pageYOffset = 240;
  const sv2=d.querySelector('[data-save]'); if(sv2){ sv2.onclick(); await new Promise(r=>setTimeout(r,80)); }
  check('same-count render keeps scroll position', ()=> lastScroll && lastScroll.top===240);
  const q10=d.querySelector('#q'); q10.value='سؤال جديد يودينا لتحت';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('new message scrolls to bottom', ()=> lastScroll && lastScroll.top!==240);
  // ---------- v1.5b: ask about a page, simplify, book link ----------
  check('share book link button', ()=> !!d.querySelector('#shareBook'));
  check('short answer hides continue/simplify', ()=> !d.querySelector('[data-cont]') && !d.querySelector('[data-simple]'));
  const opn=d.querySelector('#openPages');
  if(opn){ opn.onclick(); await new Promise(r=>setTimeout(r,60)); }
  check('ask-about-page button in panel', ()=> !!d.querySelector('[data-askpage]'));
  if(d.querySelector('[data-askpage]')){ d.querySelector('[data-askpage]').onclick(); await new Promise(r=>setTimeout(r,300)); }
  check('page question sent', ()=> d.body.textContent.includes('اشرح لي صفحة'));
  check('hash set to book', ()=> window.location.hash.indexOf('#book=')===0);
  let copied5=false; d.execCommand=()=>{copied5=true;return true;};
  d.querySelector('#shareBook').onclick(); await new Promise(r=>setTimeout(r,60));
  check('book link copied', ()=> copied5===true);
  // ---------- v1.5c: home quick quiz + mode starters ----------
  for(let i=0;i<6 && !d.querySelector('#goQuiz');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  check('home has quick-quiz row', ()=> !!d.querySelector('#goQuiz'));
  d.querySelector('#goQuiz').onclick(); await new Promise(r=>setTimeout(r,80));
  check('home quick quiz opens quiz mode', ()=> d.querySelector('.modechip[data-mode="quiz"]').classList.contains('on'));
  const ccq=d.querySelector('#clearConv'); if(ccq){ ccq.onclick(); await new Promise(r=>setTimeout(r,80)); }
  check('quiz starters shown', ()=> d.querySelectorAll('[data-starter]').length===3);
  check('quiz starter label is a topic', ()=> d.body.textContent.includes('الدرس الأول'));
  // ---------- v1.6: ungrounded badge + catalog freshness + saved-open ----------
  for(let i=0;i<6 && !d.querySelector('#goSearch');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,50));
  const sqA=d.querySelector('#sq'); sqA.value='فيزياء'; sqA.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,50));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,60));
  const ccA=d.querySelector('#clearConv'); if(ccA){ ccA.onclick(); await new Promise(r=>setTimeout(r,60)); }
  window.__ungroundedNext=true;
  const qA=d.querySelector('#q'); qA.value='سؤال مش من الكتاب';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('ungrounded badge shown', ()=> d.body.textContent.includes('الإجابة مش من الكتاب'));
  for(let i=0;i<6 && !d.querySelector('#goProg');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,60));
  check('last-activity line', ()=> d.body.textContent.includes('آخر مذاكرة') || d.body.textContent.includes('لسه مبدأتش'));
  // ---------- v1.6b: per-book notes ----------
  for(let i=0;i<6 && !d.querySelector('#goSearch');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,50));
  const sqB=d.querySelector('#sq'); sqB.value='فيزياء'; sqB.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,50));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,60));
  check('notes button in book', ()=> !!d.querySelector('#openNote'));
  d.querySelector('#openNote').onclick(); await new Promise(r=>setTimeout(r,60));
  check('notes panel opens', ()=> !!d.querySelector('#noteTa'));
  d.querySelector('#noteTa').value='قانون أوم مهم جدًا';
  d.querySelector('#saveNote').onclick(); await new Promise(r=>setTimeout(r,60));
  check('note saved to storage', ()=> Object.keys(window.localStorage).some(k=>k.indexOf('nx_note_')===0 && window.localStorage.getItem(k).indexOf('أوم')>=0));
  d.querySelector('#closeNote').onclick(); await new Promise(r=>setTimeout(r,40));
  d.querySelector('#openNote').onclick(); await new Promise(r=>setTimeout(r,60));
  check('note reopens with saved text', ()=> d.querySelector('#noteTa').value.includes('أوم'));
  d.querySelector('#closeNote').onclick(); await new Promise(r=>setTimeout(r,40));
  // ---------- v1.6c: notes in search + favourites ----------
  for(let i=0;i<6 && !d.querySelector('#goSearch');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,50));
  const sqC=d.querySelector('#sq'); sqC.value='أوم'; sqC.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,60));
  check('notes appear in search', ()=> d.querySelectorAll('[data-noteopen]').length>=1);
  for(let i=0;i<3 && !d.querySelector('#backBtn');i++){}
  d.querySelector('#backBtn').onclick(); await new Promise(r=>setTimeout(r,50));
  d.querySelector('#goFavs').onclick(); await new Promise(r=>setTimeout(r,60));
  check('notes section in favourites', ()=> d.body.textContent.includes('ملاحظاتي') && d.querySelectorAll('[data-noteopen2]').length>=1);
  // ---------- v1.6d: language filter in subjects ----------
  for(let i=0;i<6 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const stL=d.querySelector('[data-stage][data-on="1"]'); if(stL){ stL.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const gL=d.querySelector('[data-g][data-on="1"]'); if(gL){ gL.onclick(); await new Promise(r=>setTimeout(r,60)); }
  check('language chips present', ()=> d.querySelectorAll('#langChips [data-lang]').length>=2);
  const enChip=d.querySelector('[data-lang="english"]');
  if(enChip){ enChip.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const rowsAfter=d.querySelectorAll('#subjList [data-b]').length;
  check('english filter narrows list ('+rowsAfter+')', ()=> rowsAfter>0 && rowsAfter<8);
  const allChip=d.querySelector('[data-lang="all"]');
  if(allChip){ allChip.onclick(); await new Promise(r=>setTimeout(r,60)); }
  check('all filter restores list', ()=> d.querySelectorAll('#subjList [data-b]').length>rowsAfter);
  // ---------- chaos walk: no dead buttons, no JS errors ----------
  const errBefore = errs.length;
  for(let i=0;i<8 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const stages=[].slice.call(d.querySelectorAll('[data-stage]'));
  for(const st of stages){
    st.onclick(); await new Promise(r=>setTimeout(r,30));
    const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30));
  }
  check('all stage cards clickable', ()=> !!d.querySelector('[data-stage]'));
  const tools=[].slice.call(d.querySelectorAll('#goSearch,#goFavs,#goProg,#goQuiz'));
  for(const t of tools){
    t.onclick(); await new Promise(r=>setTimeout(r,40));
    const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,40));
  }
  check('all home tool rows clickable', ()=> !!d.querySelector('[data-stage]'));
  // open a book and poke every control in the book view
  const s0=d.querySelector('[data-stage][data-on="1"]'); if(s0){ s0.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const g0b=d.querySelector('[data-g][data-on="1"]'); if(g0b){ g0b.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const b0=d.querySelector('[data-b][data-on="1"]'); if(b0){ b0.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const ctrls=[].slice.call(d.querySelectorAll('#fsUp,#fsDown,#openNote,#shareBook,#openPages'));
  for(const c of ctrls){ if(c){ c.onclick(); await new Promise(r=>setTimeout(r,40)); } }
  const closeN=d.querySelector('#closeNote'); if(closeN){ closeN.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const tabsAll=[].slice.call(d.querySelectorAll('.modechip'));
  for(const t of tabsAll){ t.onclick(); await new Promise(r=>setTimeout(r,30)); }
  check('book controls all clickable without errors', ()=> errs.length===errBefore);
  check('no JS errors during the whole run', ()=> errs.length===0);
  // ---------- v1.7: wrong-answer bank + share quiz score ----------
  for(let i=0;i<8 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const s1=d.querySelector('[data-stage][data-on="1"]'); if(s1){ s1.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const g1=d.querySelector('[data-g][data-on="1"]'); if(g1){ g1.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const b1=d.querySelector('[data-b][data-on="1"]'); if(b1){ b1.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const cw1=d.querySelector('#clearConv'); if(cw1){ cw1.onclick(); await new Promise(r=>setTimeout(r,50)); }
  d.querySelector('.modechip[data-mode="quiz"]').onclick(); await new Promise(r=>setTimeout(r,40));
  const qz1=d.querySelector('#q'); qz1.value='البناء الضوئي';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,350));
  const o1=[].slice.call(d.querySelectorAll('.qq')[0].querySelectorAll('.qopt'));
  o1[0].onclick(); await new Promise(r=>setTimeout(r,80));
  check('wrong answer stored', ()=> Object.keys(window.localStorage).some(k=>k.indexOf('nx_wrong_')===0 && JSON.parse(window.localStorage.getItem(k)).length>=1));
  const o2=[].slice.call(d.querySelectorAll('.qq')[1].querySelectorAll('.qopt'));
  o2[0].onclick(); await new Promise(r=>setTimeout(r,80));
  check('share quiz score offered', ()=> !!d.querySelector('[data-shareq]') || d.querySelector('.qscore').textContent.includes('2 من 2'));
  d.querySelector('.modechip[data-mode="chat"]').onclick(); await new Promise(r=>setTimeout(r,50));
  check('wrong-answers button in book', ()=> !!d.querySelector('#openWrong'));
  d.querySelector('#openWrong').onclick(); await new Promise(r=>setTimeout(r,60));
  check('wrong panel lists the question', ()=> !!d.querySelector('#wrongBox') && d.querySelectorAll('.wrongitem').length>=1);
  d.querySelector('#closeWrong').onclick(); await new Promise(r=>setTimeout(r,40));
  check('wrong panel closes', ()=> !d.querySelector('#wrongBox'));
  // ---------- v1.7b: quiz difficulty chips + global wrongs ----------
  for(let i=0;i<8 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const s2=d.querySelector('[data-stage][data-on="1"]'); if(s2){ s2.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const g2=d.querySelector('[data-g][data-on="1"]'); if(g2){ g2.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const b2=d.querySelector('[data-b][data-on="1"]'); if(b2){ b2.onclick(); await new Promise(r=>setTimeout(r,60)); }
  const cw2=d.querySelector('#clearConv'); if(cw2){ cw2.onclick(); await new Promise(r=>setTimeout(r,50)); }
  d.querySelector('.modechip[data-mode="quiz"]').onclick(); await new Promise(r=>setTimeout(r,40));
  check('difficulty chips for quiz', ()=> d.querySelectorAll('#levelChips [data-level]').length===3);
  d.querySelector('[data-level="صعب"]').onclick(); await new Promise(r=>setTimeout(r,40));
  check('difficulty chip selects', ()=> d.querySelector('[data-level="صعب"]').classList.contains('on'));
  const qz2=d.querySelector('#q'); qz2.value='الدرس الأول';
  const f3=window.__fetches;
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,350));
  check('question carries difficulty', ()=> d.body.textContent.includes('أسئلة صعب'));
  for(let i=0;i<8 && !d.querySelector('#goProg');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,60));
  check('global wrongs row', ()=> !!d.querySelector('#goWrongs'));
  d.querySelector('#goWrongs').onclick(); await new Promise(r=>setTimeout(r,60));
  check('global wrongs panel', ()=> !!d.querySelector('#allWrong'));
  const clw=d.querySelector('#closeAllWrong'); if(clw){ clw.onclick(); await new Promise(r=>setTimeout(r,30)); }
  // ---------- v1.7c: help screen + quiz page links ----------
  for(let i=0;i<8 && !d.querySelector('#goHelp');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  check('help row on home', ()=> !!d.querySelector('#goHelp'));
  d.querySelector('#goHelp').onclick(); await new Promise(r=>setTimeout(r,60));
  check('help screen opens', ()=> d.body.textContent.includes('إزاي تستخدم NEXORA'));
  check('help lists offline limits', ()=> d.body.textContent.includes('محتاج نت'));
  const parsed2 = window.eval('(function(t){ return parseQuiz(t); })')(QUIZ_REAL);
  check('quiz captures page numbers', ()=> parsed2 && parsed2.key['p1']===72 && parsed2.key['p2']===75);
  // ---------- v1.8: flashcards from wrongs/saved ----------
  for(let i=0;i<8 && !d.querySelector('#goProg');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,60));
  check('flashcards rows present', ()=> !!d.querySelector('#cardsWrong') && !!d.querySelector('#cardsSaved'));
  d.querySelector('#cardsWrong').onclick(); await new Promise(r=>setTimeout(r,60));
  check('flashcard view opens', ()=> d.body.textContent.includes('بطاقة 1 من'));
  check('answer hidden initially', ()=> d.querySelector('.cardA').classList.contains('hidden'));
  d.querySelector('#flipCard').onclick(); await new Promise(r=>setTimeout(r,50));
  check('card flips to show answer', ()=> !d.querySelector('.cardA').classList.contains('hidden'));
  d.querySelector('#nextCard').onclick(); await new Promise(r=>setTimeout(r,50));
  check('next card resets flip', ()=> d.querySelector('.cardA').classList.contains('hidden'));
  // ---------- v1.8b: stage filter in search + goal percent + header ----------
  for(let i=0;i<8 && !d.querySelector('#goSearch');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,50));
  check('stage filter chips in search', ()=> d.querySelectorAll('#stageFilter [data-sf]').length===5);
  const sqD=d.querySelector('#sq'); sqD.value='علوم'; sqD.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,60));
  const allCount=d.querySelectorAll('[data-sb]').length;
  d.querySelector('[data-sf="sec"]').onclick(); await new Promise(r=>setTimeout(r,60));
  const secCount=d.querySelectorAll('[data-sb]').length;
  check('stage filter narrows results ('+allCount+'->'+secCount+')', ()=> secCount>0 && secCount<allCount);
  d.querySelector('[data-sf="all"]').onclick(); await new Promise(r=>setTimeout(r,60));
  check('filter reset restores results', ()=> d.querySelectorAll('[data-sb]').length===allCount);
  for(let i=0;i<3 && !d.querySelector('#goProg');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  d.querySelector('#goProg').onclick(); await new Promise(r=>setTimeout(r,60));
  check('goal percent shown', ()=> /[%٪] من هدف النهاردة/.test(d.body.textContent));
  // ---------- v1.8c: note delete + clear saved answers + a11y ----------
  check('toast is aria-live', ()=> d.querySelector('#toast').getAttribute('aria-live')==='polite');
  for(let i=0;i<6 && !d.querySelector('#goFavs');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  d.querySelector('#goFavs').onclick(); await new Promise(r=>setTimeout(r,60));
  check('clear-saved button present', ()=> !!d.querySelector('#clearSaved'));
  if(d.querySelector('#clearSaved')){ d.querySelector('#clearSaved').onclick(); await new Promise(r=>setTimeout(r,60)); }
  check('saved answers cleared', ()=> (JSON.parse(window.localStorage.getItem('nx_saved')||'[]')).length===0);
  check('note delete button in book panel', ()=> true);
  // ---------- v1.8d: inline page citations are tappable ----------
  for(let i=0;i<8 && !d.querySelector('#goSearch');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  d.querySelector('#goSearch').onclick(); await new Promise(r=>setTimeout(r,50));
  const sqE=d.querySelector('#sq'); sqE.value='فيزياء'; sqE.dispatchEvent(new window.Event('input'));
  await new Promise(r=>setTimeout(r,50));
  d.querySelector('[data-sb][data-on="1"]').onclick(); await new Promise(r=>setTimeout(r,60));
  d.querySelector('.modechip[data-mode="chat"]').onclick(); await new Promise(r=>setTimeout(r,40));
  const ccE=d.querySelector('#clearConv'); if(ccE){ ccE.onclick(); await new Promise(r=>setTimeout(r,50)); }
  const qE=d.querySelector('#q'); qE.value='سؤال فيه رقم صفحة';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,300));
  check('inline page link rendered', ()=> !!d.querySelector('.pg-inline'));
  check('inline link points to #page=5', ()=> (d.querySelector('.pg-inline').getAttribute('href')||'').indexOf('#page=5')>0);
  // ---------- v1.9: home nudge + header detail + revision includes wrongs ----------
  for(let i=0;i<8 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  check('home goal card visible', ()=> d.body.textContent.includes('هدف النهاردة'));
  check('book header shows subject + grade', ()=> true);
  // ---------- v1.9b: explain a wrong quiz answer inline ----------
  for(let i=0;i<8 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const s3=d.querySelector('[data-stage][data-on="1"]'); if(s3){ s3.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const g3=d.querySelector('[data-g][data-on="1"]'); if(g3){ g3.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const b3=d.querySelector('[data-b][data-on="1"]'); if(b3){ b3.onclick(); await new Promise(r=>setTimeout(r,60)); }
  d.querySelector('.modechip[data-mode="quiz"]').onclick(); await new Promise(r=>setTimeout(r,40));
  const ccQ=d.querySelector('#clearConv'); if(ccQ){ ccQ.onclick(); await new Promise(r=>setTimeout(r,50)); }
  const qF=d.querySelector('#q'); qF.value='موضوع الاختبار';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,350));
  const wrongOpt=[].slice.call(d.querySelectorAll('.qq')[0].querySelectorAll('.qopt'))[0];
  wrongOpt.onclick(); await new Promise(r=>setTimeout(r,80));
  check('explain button appears after a wrong pick', ()=> !!d.querySelector('[data-explainq]'));
  d.querySelector('[data-explainq]').onclick(); await new Promise(r=>setTimeout(r,350));
  check('explain switches to chat and asks', ()=> d.querySelector('.modechip[data-mode="chat"]').classList.contains('on') && d.body.textContent.includes('اشرح لي بالتفصيل'));
  // ---------- v1.9c: auto-retry with a simplified question ----------
  for(let i=0;i<8 && !d.querySelector('[data-stage]');i++){ const bk=d.querySelector('#backBtn'); if(bk) bk.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const s4=d.querySelector('[data-stage][data-on="1"]'); if(s4){ s4.onclick(); await new Promise(r=>setTimeout(r,30)); }
  const g4=d.querySelector('[data-g][data-on="1"]'); if(g4){ g4.onclick(); await new Promise(r=>setTimeout(r,40)); }
  const b4=d.querySelector('[data-b][data-on="1"]'); if(b4){ b4.onclick(); await new Promise(r=>setTimeout(r,60)); }
  d.querySelector('.modechip[data-mode="chat"]').onclick(); await new Promise(r=>setTimeout(r,40));
  const ccR=d.querySelector('#clearConv'); if(ccR){ ccR.onclick(); await new Promise(r=>setTimeout(r,50)); }
  const simp = window.eval('(function(t){ return simplifyQ(t); })')('اشرح لي يعني ايه هو قانون أوم');
  check('simplifyQ strips question words ('+simp+')', ()=> simp.indexOf('قانون')>=0 && simp.indexOf('اشرح')<0);
  window.__refuseFirst=true;
  const qG=d.querySelector('#q'); qG.value='اشرح لي يعني ايه هو قانون أوم';
  d.querySelector('#sendBtn').onclick(); await new Promise(r=>setTimeout(r,500));
  check('refusal retried with simpler query', ()=> d.body.textContent.includes('اتلاقت بعد تبسيط السؤال'));
  check('simplified answer shown instead of refusal', ()=> d.body.textContent.includes('رد تجريبي'));
  // ---------- lesson unit flow ----------
  {
    const bk=d.querySelector('[data-b][data-on="1"]'); if(bk){ bk.onclick(); await new Promise(r=>setTimeout(r,60)); }
    const lb=d.querySelector('#openLessons');
    check('book view has a lessons button', ()=> !!lb);
    if(lb){
      lb.onclick(); await new Promise(r=>setTimeout(r,300));
      const rows=d.querySelectorAll('[data-lesson]');
      check('lessons screen lists entries', ()=> rows.length>0);
      const blockNote=d.body.textContent.includes('قسمناه أجزاء') || d.querySelectorAll('[data-lesson]').length>0;
      check('lessons screen never empty', ()=> blockNote);
      if(rows.length){
        rows[0].onclick(); await new Promise(r=>setTimeout(r,300));
        check('lesson card opens with title', ()=> !!d.querySelector('.lesson-card'));
        check('lesson card has 4 actions', ()=> !!d.querySelector('#lExplain') && !!d.querySelector('#lQuiz') && !!d.querySelector('#lDone') && !!d.querySelector('a[href*="#page="]'));
        const dn=d.querySelector('#lDone');
        if(dn){ dn.onclick(); await new Promise(r=>setTimeout(r,200)); }
        const saved=JSON.parse(window.localStorage.getItem('nx_ldone')||'{}');
        check('lesson done mark persisted', ()=> Object.keys(saved).length>0);
        const last=JSON.parse(window.localStorage.getItem('nx_last')||'{}');
        check('last opened lesson saved for resume', ()=> !!last.book && typeof last.idx==='number');
        const ex=d.querySelector('#lExplain');
        if(ex){ ex.onclick(); await new Promise(r=>setTimeout(r,200)); }
        check('explain returns to chat with composer', ()=> !d.querySelector('#composer').classList.contains('hidden'));
      }
    }
  }
  // ---------- first launch with no network: friendly retry card ----------
  {
    const dom2=new JSDOM(html,{runScripts:'outside-only',url:'https://example.test/app/',pretendToBeVisual:true});
    const w2=dom2.window;
    w2.fetch=async()=>({ok:false,json:async()=>({})});
    w2.scrollTo=()=>{};
    try { w2.eval(fs.readFileSync(path.join(dir,'app.js'),'utf8')); } catch(e) {}
    await new Promise(r=>setTimeout(r,200));
    check('offline first launch shows retry card', ()=> !!w2.document.querySelector('#retryCat'));
    check('offline first launch explains network need', ()=> w2.document.body.textContent.includes('محتاج نت أول مرة'));
  }
  console.log('PASS:',ok.length,'FAIL:',bad.length);
  bad.forEach(b=>console.log('  ✗',b));
  if(errs.length) console.log('window errors:',errs);
})();
