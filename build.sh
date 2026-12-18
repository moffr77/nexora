#!/bin/bash
# Build NEXORA. No arguments: the version comes from ./VERSION.
#   VERSION       -> android:versionName
#   versionCode   -> derived from VERSION (major*10000 + minor*100 + patch), so it always grows
#   APP_VER       -> baked into app.js, and checked against VERSION before the APK is accepted
#   CI tag build  -> refuses to build when VERSION disagrees with the tag
# Toolchain paths can be overridden with environment variables; the defaults match the
# machine this was developed on.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

VN="$(tr -d '[:space:]' < VERSION)"
[ -n "$VN" ] || { echo "VERSION is empty"; exit 1; }
IFS=. read -r MA MI PA <<<"$VN"
VC=$(( MA*10000 + MI*100 + PA ))

# the tag and the artifact must never disagree
if [ -n "${GITHUB_REF_NAME:-}" ] && [ "${GITHUB_REF_TYPE:-}" = "tag" ]; then
  [ "$GITHUB_REF_NAME" = "v$VN" ] || { echo "tag $GITHUB_REF_NAME does not match VERSION $VN"; exit 1; }
fi

# The toolchain can come from this machine's layout or from a CI runner's SDK.
SDK="${NEXORA_SDK:-${ANDROID_HOME:-/tmp/sdk}}"
BT="${BT:-$( [ -d "$SDK/bt/android-14" ] && echo "$SDK/bt/android-14" || ls -d "$SDK"/build-tools/*/ 2>/dev/null | sort -V | tail -1 )}"
BT="${BT%/}"
PLAT="${PLAT:-$( [ -f "$SDK/p35/android-35/android.jar" ] && echo "$SDK/p35/android-35/android.jar" || ls "$SDK"/platforms/android-*/android.jar 2>/dev/null | sort -V | tail -1 )}"
ECJ="${ECJ:-$SDK/ecj.jar}"
[ -x "$BT/aapt2" ] || { echo "missing $BT/aapt2 (set NEXORA_SDK)"; exit 1; }

rm -rf build && mkdir -p build/gen build/classes build/dex build/assets/www/fonts
# every one of these is required: a missing input must stop the build, not produce an empty app
for f in index.html app.js styles.css fonts.css logo.jpg manifest.webmanifest; do
  [ -f "app/$f" ] || { echo "FATAL: app/$f is missing"; exit 1; }
  cp "app/$f" build/assets/www/
done
ls app/fonts/*.woff2 >/dev/null 2>&1 || { echo "FATAL: app/fonts has no woff2"; exit 1; }
cp app/fonts/*.woff2 build/assets/www/fonts/
mkdir -p build/assets/www/data
for f in catalog.json gen.js; do
  [ -f "app/data/$f" ] || { echo "FATAL: app/data/$f is missing (gen.js is the lesson bank)"; exit 1; }
  cp "app/data/$f" build/assets/www/data/
done

# the cache-buster must change whenever the app does, or a returning student keeps
# running the previous app.js from cache
python3 - "$ROOT" <<'PYEOF'
import re, hashlib, sys, pathlib
root = pathlib.Path(sys.argv[1])
idx = root / "build/assets/www/index.html"
s = idx.read_text(encoding="utf-8")
h = hashlib.sha1((root / "build/assets/www/app.js").read_bytes() + (root / "build/assets/www/styles.css").read_bytes()).hexdigest()[:10]
v = str(int(h, 16) % 1000000000)
s = re.sub(r'app\.js\?v=[0-9a-z]+', 'app.js?v=' + v, s)
s = re.sub(r'styles\.css\?v=[0-9a-z]+', 'styles.css?v=' + v, s)
idx.write_text(s, encoding="utf-8")
print("cache-buster", v)
PYEOF

sed -i "s/const APP_VER = '[^']*';/const APP_VER = '$VN';/" build/assets/www/app.js
grep -q "const APP_VER = '$VN';" build/assets/www/app.js || { echo "APP_VER injection failed"; exit 1; }

sed "s/android:versionCode=\"[0-9]*\"/android:versionCode=\"$VC\"/;s/android:versionName=\"[^\"]*\"/android:versionName=\"$VN\"/" \
  android/AndroidManifest.xml > build/AndroidManifest.xml

"$BT/aapt2" compile --dir android/res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$PLAT" --manifest build/AndroidManifest.xml -R build/res.zip \
  -A build/assets --java build/gen --auto-add-overlay --min-sdk-version 23 --target-sdk-version 34
find android/src build/gen -name '*.java' > build/sources.txt
java -jar "$ECJ" -source 8 -target 8 -encoding UTF-8 -nowarn -proceedOnError \
  -classpath "$PLAT" -d build/classes @build/sources.txt 2>&1 | tail -5
(cd build/classes && zip -q -r ../classes.jar .)
"$BT/d8" --lib "$PLAT" --min-api 23 --release --output build/dex build/classes.jar

(cd build/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk build/aligned.apk

# signing material comes from the environment and is never committed.
# The keystore can arrive as a path (NEXORA_KEYSTORE) or as the base64 blob in
# NEXORA_KEYSTORE_B64 — the second is what CI holds, and decoding it here keeps
# the key inside this build instead of depending on another step's environment.
echo "signing inputs: b64=${#NEXORA_KEYSTORE_B64} chars, path=${NEXORA_KEYSTORE:-none}, alias=${NEXORA_KEY_ALIAS:-none}"
if [ -z "${NEXORA_KEYSTORE:-}" ] && [ -n "${NEXORA_KEYSTORE_B64:-}" ]; then
  printf '%s' "$NEXORA_KEYSTORE_B64" | base64 -d > build/ks.keystore || { echo "the keystore blob is not base64"; exit 1; }
  echo "keystore decoded: $(wc -c < build/ks.keystore) bytes"
  export NEXORA_KEYSTORE=build/ks.keystore
fi
KS="${NEXORA_KEYSTORE:-}"
if [ -n "$KS" ] && [ -f "$KS" ]; then
  "$BT/apksigner" sign --ks "$KS" \
    --ks-pass "pass:${NEXORA_KS_PASS:?}" --key-pass "pass:${NEXORA_KEY_PASS:?}" \
    --ks-key-alias "${NEXORA_KEY_ALIAS:-nexora}" --out "nexora-$VN.apk" build/aligned.apk
else
  echo "no NEXORA_KEYSTORE: leaving the APK unsigned at build/aligned.apk"
  cp build/aligned.apk "nexora-$VN-unsigned.apk"
fi

# the web assets must be inside the APK, or the app opens blank
APK="nexora-$VN.apk"; [ -f "$APK" ] || APK="nexora-$VN-unsigned.apk"
N=$(unzip -l "$APK" | grep -c "assets/www/") || true
F=$(unzip -l "$APK" | grep -c "assets/www/fonts/.*woff2") || true
if [ "$N" -lt 11 ] || [ "$F" -lt 6 ]; then echo "FATAL: assets/www=$N woff2=$F inside the APK"; exit 1; fi
echo "assets inside APK: $N files (woff2: $F)"

# the artifact must agree with VERSION, or this build is not shippable
GOT=$("$BT/aapt2" dump badging "$APK" | sed -n "s/.*versionName='\([^']*\)'.*/\1/p" | head -1)
[ "$GOT" = "$VN" ] || { echo "FATAL: APK says versionName=$GOT, VERSION says $VN"; exit 1; }
echo "versionName in the artifact: $GOT"
ls -l "$APK"; sha256sum "$APK"
