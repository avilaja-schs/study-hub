#!/bin/sh
# Fresh local database, local server, then the end-to-end test.
cd "$(dirname "$0")"
pkill -f "wrangler dev" 2>/dev/null; sleep 1; rm -rf .wrangler/state
python3 build.py || exit 1
npx wrangler dev --port 8788 > /tmp/wrangler.log 2>&1 &
for i in $(seq 1 30); do curl -s -X POST localhost:8788/api/boot -d '{}' >/dev/null 2>&1 && break; sleep 1; done
export NODE_PATH="${NODE_PATH:-/opt/npm-tools/node_modules}"
node test-kelp.js || exit 1
node test-e2e.js; code=$?
[ $code = 0 ] && { node test-buzz.js; code=$?; }
[ $code = 0 ] && { node test-arcade.js; code=$?; }
[ $code = 0 ] && { node test-home.js; code=$?; }
[ $code = 0 ] && { SHOTS=/tmp/claude-0/s/399281964540/scratchpad/phone node test-phone.js; code=$?; }
pkill -f "wrangler dev"
exit $code
