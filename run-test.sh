#!/bin/sh
# Fresh local database, local server, then the end-to-end test.
cd "$(dirname "$0")"
pkill -f "wrangler pages dev" 2>/dev/null; sleep 1; rm -rf .wrangler/state
python3 build.py || exit 1
npx wrangler pages dev public --port 8788 --d1 DB=local-dev --compatibility-date=2026-12-01 > /tmp/wrangler.log 2>&1 &
for i in $(seq 1 30); do curl -s -X POST localhost:8788/api/boot -d '{}' >/dev/null 2>&1 && break; sleep 1; done
NODE_PATH=/opt/npm-tools/node_modules node test-e2e.js; code=$?
pkill -f "wrangler pages dev"
exit $code
