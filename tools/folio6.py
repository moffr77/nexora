# -*- coding: utf-8 -*-
"""Printed folio by sequence, not by offset: a page gets a printed number only if it sits
inside a run of >=5 consecutive pages whose header/footer numbers increase by exactly one.
Everything else stays unknown, and the app then shows the scan page as the scan page."""
import re,glob,json,os,unicodedata
from collections import Counter,defaultdict
AR2LAT=str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789')
def lines_of(path):
    t=open(path,encoding='utf-8',errors='ignore').read()
    t=unicodedata.normalize('NFKC',t).translate(AR2LAT); t=re.sub('[\u064B-\u0652\u0670]','',t)
    return [re.sub(r'\s+',' ',l).strip() for l in t.split('\n') if l.strip()]
def cands(path):
    L=lines_of(path)
    if not L: return []
    out=[]
    for l in L[:1]+L[-3:]:
        m=re.fullmatch(r'[^\d\w]{0,3}(\d{1,3})[^\d\w]{0,3}',l)
        if m:
            v=int(m.group(1))
            if 1<=v<=400: out.append(v)
    return out
def build(bid,minrun=5):
    paths={}
    for p in glob.glob(f'/tmp/nexora/ocr/{bid}/p*.txt'):
        paths[int(re.search(r'p(\d+)\.txt',p).group(1))]=p
    ns=sorted(paths)
    cs={n:set(cands(paths[n])) for n in ns}
    # dp over (page, value): longest run ending here
    best={}; prev={}
    for n in ns:
        for v in cs[n]:
            l=1; pv=None
            if (n-1) in cs and (v-1) in cs[n-1]:
                l=best.get((n-1,v-1),1)+1; pv=(n-1,v-1)
            best[(n,v)]=l; prev[(n,v)]=pv
    keep={}
    for (n,v),l in best.items():
        if l>=minrun:
            cur=(n,v)
            for _ in range(l):
                keep[cur[0]]=cur[1]
                cur=prev.get(cur)
                if not cur: break
    known=len(keep)
    frac=known/len(ns) if ns else 0
    status='ok' if frac>=0.7 else ('sections' if frac>=0.35 else 'unknown')
    return {str(n):keep.get(n) for n in ns},status,known,len(ns)
if __name__=='__main__':
    out={}; st=Counter()
    for d in sorted(glob.glob('/tmp/nexora/ocr/*')):
        bid=os.path.basename(d); mp,s,k,t=build(bid)
        out[bid]={'printed':mp,'status':s,'known':k,'pages':t}; st[s]+=1
    json.dump(out,open('/tmp/genwork/folio6.json','w'),ensure_ascii=False)
    tot=sum(v['pages'] for v in out.values()); kn=sum(v['known'] for v in out.values())
    print('books',len(out),dict(st),'| pages with printed',kn,'/',tot,round(kn/tot,3))
    for b in ('Christian_1sec_t1','Italiano_language_Sec2_Tr1','Math_Ar_prep3_t1','Science_AR_Prp3_Tr1'):
        r=out.get(b)
        if r: print(' ',b[:30],r['status'],r['known'],'/',r['pages'],'| p67/p22/p10',r['printed'].get('67'),r['printed'].get('22'),r['printed'].get('10'))
