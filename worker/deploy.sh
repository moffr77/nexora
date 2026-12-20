#!/usr/bin/env bash
# NEXORA worker deploy — guard + deploy in one script.
#
# Rule (parent, 20 Dec 2026): upload to the repo FIRST, then deploy to production.
# A rule that is not enforced by a machine gets broken again, so this script refuses
# to deploy while worker/ differs from the last commit.
#
# Usage:  CF_TOKEN=... ./deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

# GUARD: the bytes about to be deployed must already be in the repo.
# Compares the local file with the repo's copy over the public API, so it does not
# depend on the local clone being up to date (it usually is not: edits go in through
# the GitHub web editor).
REPO=moffr77/nexora
REMOTE=$(curl -s "https://api.github.com/repos/$REPO/contents/worker/worker.build.js" \
  | python3 -c "import sys,json,base64;d=json.load(sys.stdin);print(base64.b64decode(d.get('content','')).decode('utf-8','replace'),end='')")
LOCAL=$(cat worker/worker.build.js)
if [ "$REMOTE" != "$LOCAL" ]; then
  echo "DEPLOY REFUSED: worker/worker.build.js on disk is NOT what is in the repo." >&2
  echo "Push it first (github.com/$REPO/edit/main/worker/worker.build.js), then deploy." >&2
  exit 3
fi
echo "guard ok: build matches $REPO@main"

cd worker
ACCT=eb3de8e6d4e09e6f9496a7aa8815eae2
: "${CF_TOKEN:?CF_TOKEN not set}"
META="${META:-/tmp/meta.json}"
[ -f "$META" ] || { echo "missing $META (worker metadata json)" >&2; exit 2; }

node --check worker.build.js

curl -s -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACCT/workers/scripts/nexora-beta" \
  -H "Authorization: Bearer $CF_TOKEN" \
  -F "metadata=@$META;type=application/json" \
  -F "worker.js=@worker.build.js;type=application/javascript+module;filename=worker.js" \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print('deploy ok',d.get('success'),d.get('errors'));sys.exit(0 if d.get('success') else 1)"
