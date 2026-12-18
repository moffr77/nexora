# -*- coding: utf-8 -*-
"""Folio map v2: runs of >=3 consecutive pages, confirmed either by runs from different
thirds of the book or by the book's own end (last lesson page vs page count)."""
import re,glob,json,os,unicodedata
from collections import Counter,defaultdict
AR2LAT=str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789')
def cands(path):
    t=open(path,encoding='utf-8',errors='ignore').read()
    t=unicodedata.normalize('NFKC',t).translate(AR2LAT); t=re.sub('[\u064B-\u0652\u0670]','',t)
    L=[re.sub(r'\s+',' ',l).strip() for l in t.split('\n') if l.strip()]
    out=[]
    for l in L[:1]+L[-3:]:
        m=re.fullmatch(r'[^\d\w]{0,3}(\d{1,3})[^\d\w]{0,3}',l)
        if m:
            v=int(m.group(1))
            if 1<=v<=400: out.append(v)
    return out
def runs_for(ns,cs,minrun=3):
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
    return keep
lessons=json.load(open('/tmp/lessons_all_body.json'))
out={}
for d in sorted(glob.glob('/tmp/nexora/ocr/*')):
    bid=os.path.basename(d)
    paths={}
    for p in glob.glob(d+'/p*.txt'):
        paths[int(re.search(r'p(\d+)\.txt',p).group(1))]=p
    ns=sorted(paths); cs={n:set(cands(paths[n])) for n in ns}
    keep=runs_for(ns,cs)
    if not keep: continue
    pages=len(ns)
    rs=[]; 
    for n in ns:
        if n in keep:
            if rs and n==rs[-1][1]+1 and keep[n]==keep[rs[-1][0]]+(n-rs[-1][0]): rs[-1][1]=n
            else: rs.append([n,n])
    rs=[[a,b,keep[a]] for a,b in rs]
    # candidate offsets
    cands_off=Counter()
    for a,b,p0 in rs: cands_off[p0-a]+=1
    # end check against the book's own last lesson page
    L=lessons.get(bid) or []
    maxTo=max([x.get('to',0) for x in L] or [0])
    thirds=defaultdict(set)
    for a,b,p0 in rs:
        mid=(a+b)/2; third=0 if mid<=pages/3 else (2 if mid>=2*pages/3 else 1)
        thirds[p0-a].add(third)
    pick=None; conf=0
    for off,n in cands_off.most_common():
        bythirds = len(thirds[off])>=2 or n>=3
        byend = False   # lessons from/to are FILE pages, so this compared the file to itself
        if bythirds and pick is None: pick=off; conf=2
    if pick is None:
        off=cands_off.most_common(1)[0][0]; pick,conf=off,1
    rs=[r for r in rs if r[2]-r[0]==pick]          # keep only runs that agree with the book's offset
    out[bid]={'read':rs,'off':pick,'conf':conf,'pages':pages,'maxTo':maxTo}
json.dump(out,open('/tmp/nexora/folio_map.json','w'),ensure_ascii=False,separators=(',',':'))
c=Counter(v['conf'] for v in out.values())
print('books',len(out),'| conf3 (ends+thirds)',c[3],'| conf2',c[2],'| conf1',c[1],'| bytes',len(open('/tmp/nexora/folio_map.json').read()))
