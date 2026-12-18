const fs=require('fs'),{JSDOM}=require('jsdom');
const dir='/tmp/nexora/app';
let html=fs.readFileSync(dir+'/index.html','utf8').replace(/<script src="app\.js[^"]*"><\/script>/,'').replace(/<link rel="stylesheet"[^>]*>/,'');
const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://x.test/'});const w=dom.window;
w.__CATALOG__=JSON.parse(fs.readFileSync(dir+'/data/catalog.json','utf8'));
w.fetch=async()=>({ok:false}); w.scrollTo=()=>{};
w.eval(fs.readFileSync(dir+'/data/gen.js','utf8'));
w.eval(fs.readFileSync(dir+'/app.js','utf8'));
const G=w.__GEN__;
let total=0, bad=0;
Object.keys(G).forEach(function(k){
  const e=G[k].e||'';
  const lines=e.split('\n').filter(l=>l.indexOf('^')>-1);
  lines.forEach(function(line){
    total++;
    const out=w.fmt(line);
    // every caret expression must have become a <sup>, and no caret may survive in visible text
    const visible=out.replace(/<[^>]+>/g,'');
    const carets=(line.match(/\^/g)||[]).length;
    const sups=(out.match(/<sup>/g)||[]).length;
    const badLine = visible.indexOf('^')>-1 || sups<carets;
    if(badLine){ bad++; console.log('FAIL', k, '\n  src:', line, '\n  out:', out, '\n  visible:', visible); }
  });
});
console.log('lines with carets:', total, '| failing:', bad);
