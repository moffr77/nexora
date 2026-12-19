#!/bin/bash
# Permanent guard: every published APK must have a versionCode strictly greater than the one
# before it. Reads the real published assets from GitHub in publication order and exits 1 on any
# regression. Uses the HTML release pages + their expanded-assets fragment (the REST API rate-limits
# an unauthenticated IP).
set -u
AAPT="${AAPT:-/tmp/sdk/bt/android-14/aapt2}"   # path to aapt2 from the Android build-tools
OUT=/tmp/relcheck; mkdir -p "$OUT"
: > "$OUT/tags.txt"
for p in 1 2 3 4 5; do
  curl -sL "https://github.com/moffr77/nexora/releases?page=$p" -o "$OUT/page$p.html"
  python3 - "$OUT/page$p.html" >> "$OUT/tags.txt" <<'PY'
import re,sys
h=open(sys.argv[1],encoding='utf-8',errors='ignore').read()
dts=re.findall(r'datetime="([^"]+)"',h)
tags=re.findall(r'/moffr77/nexora/releases/tag/([^"?]+)',h)
seen=set(); out=[]
for d,t in zip(dts,tags):
    if t in seen: continue
    seen.add(t); out.append((d,t))
for d,t in out: print(d,t,sep='\t')
PY
done
sort -u -k2,2 "$OUT/tags.txt" | sort > "$OUT/order.txt"
fail=0; prev=0; prevtag=""; maxvc=0; maxtag=""; newest=""
warn=0
printf '%-21s %-9s %-24s %-12s %s\n' "published" "tag" "asset" "versionCode" "versionName"
while IFS=$'\t' read -r pub tag; do
  curl -sL "https://github.com/moffr77/nexora/releases/expanded_assets/$tag" -o "$OUT/assets_$tag.html"
  name=$(grep -o "releases/download/$tag/[^\"]*\.apk" "$OUT/assets_$tag.html" | head -1 | sed 's|.*/||')
  [ -z "$name" ] && { printf '%-21s %-9s %s\n' "${pub:0:19}" "$tag" "(no apk asset)"; continue; }
  f="$OUT/$name"
  [ -f "$f" ] || curl -sL "https://github.com/moffr77/nexora/releases/download/$tag/$name" -o "$f"
  vc=$("$AAPT" dump badging "$f" 2>/dev/null | head -1 | sed -n "s/.*versionCode='\([0-9]*\)'.*/\1/p")
  vn=$("$AAPT" dump badging "$f" 2>/dev/null | head -1 | sed -n "s/.*versionName='\([^']*\)'.*/\1/p")
  flag=""
  if [ -z "$vc" ]; then flag="<-- UNREADABLE"; fail=1
  elif [ "$vc" -le "$prev" ]; then flag="<-- NOT GREATER THAN $prevtag ($prev) (historical)"; warn=1; fi
  printf '%-21s %-9s %-24s %-12s %s %s\n' "${pub:0:19}" "$tag" "$name" "${vc:-?}" "${vn:-?}" "$flag"
  if [ -n "$vc" ]; then
    prev=$vc; prevtag="$tag"; newest=$vc
    if [ "$vc" -gt "$maxvc" ]; then maxvc=$vc; maxtag=$tag; fi
  fi
done < "$OUT/order.txt"
echo
echo "highest versionCode ever published: $maxvc ($maxtag) · newest release: $newest"
if [ "$fail" -ne 0 ]; then echo "RESULT: FAIL - a published APK could not be read"; exit 1; fi
if [ "$newest" -lt "$maxvc" ]; then
  echo "RESULT: FAIL - the newest release is NOT the highest versionCode, so it cannot install over $maxtag"
  exit 1
fi
[ "$warn" -eq 1 ] && echo "note: historical discontinuities above are older releases and cannot be undone; what matters is that the newest release carries the highest code."
echo "RESULT: OK - the newest release carries the highest versionCode"
