#!/bin/sh
# Syntax check of the scripts added to portal pages. The parts in assets/portal are one script.
set -eu
cd "$(dirname "$0")/../android/app/src/main/assets"
out=$(mktemp)
trap 'rm -f "$out"' EXIT
cat portal/*.js > "$out"
node --check - < "$out"
for file in theme.js login.js todo.js cache.js; do node --check "$file"; done
echo "scripts ok"
