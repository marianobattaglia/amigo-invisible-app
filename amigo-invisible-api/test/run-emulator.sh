#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export TEST_API_ORIGIN=http://127.0.0.1:4310 PORT=4310
: "${FIREBASE_AUTH_EMULATOR_HOST:?Firebase Auth Emulator is required}"
: "${FIRESTORE_EMULATOR_HOST:?Firestore Emulator is required}"
loopback='^(127\.0\.0\.1|localhost):[0-9]+$'
if [[ ! "$FIREBASE_AUTH_EMULATOR_HOST" =~ $loopback || ! "$FIRESTORE_EMULATOR_HOST" =~ $loopback ]]; then
  echo 'Both Firebase emulators must run on localhost.' >&2
  exit 1
fi
export GCLOUD_PROJECT=demo-amigo-invisible
node src/index.js &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for _ in {1..30}; do
  if curl -fsS "$TEST_API_ORIGIN/health" >/dev/null 2>&1; then
    node test/emulator.integration.js
    node test/digest.emulator.js
    exit
  fi
  sleep 1
done
echo 'The local API did not become ready.' >&2
exit 1
