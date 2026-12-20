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

if [ -d .git ]; then
  dirty=$(git status --porcelain -- worker/ 2>/dev/null || true)
  if [ -n "$dirty" ]; then
    echo "DEPLOY REFUSED: worker/ has changes that are not committed:" >&2
    echo "$dirty" >&2
    exit 3
  fi
  if ! git diff --quiet HEAD -- worker/worker.build.js 2>/dev/null; then
    echo "DEPLOY REFUSED: worker/worker.build.js differs from HEAD." >&2
    exit 3
  fi
fi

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
