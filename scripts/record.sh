#!/usr/bin/env bash
# Opens a page from the local dev server in a clean full-screen Chrome window
# (no tabs, address bar or extensions), ready for screen recording.
#
#   ./scripts/record.sh               http://localhost:3000
#   ./scripts/record.sh paper-tear    the /record/paper-tear page
#   ./scripts/record.sh /docs         any other path
#
# Cmd+Q closes it. Your normal Chrome is not affected.
set -euo pipefail

BASE_URL="http://localhost:3000"
CHROME="/Applications/Google Chrome.app"
PROFILE_DIR="${TMPDIR:-/tmp}/componentry-record-chrome"
RECORD_DIR="$(cd "$(dirname "$0")/.." && pwd)/apps/web/app/record"

target="${1:-/}"
case "$target" in
  /*) path="$target" ;;
  *)
    path="/record/$target"
    if [[ ! -f "$RECORD_DIR/$target/page.tsx" ]]; then
      echo "No recording page for '$target'. Available:"
      for page in "$RECORD_DIR"/*/page.tsx; do
        echo "  $(basename "$(dirname "$page")")"
      done
      exit 1
    fi
    ;;
esac

if ! curl -s -o /dev/null --max-time 60 "$BASE_URL$path"; then
  echo "Nothing is answering at $BASE_URL. Run 'pnpm dev' first."
  exit 1
fi

# A separate profile makes Chrome start fresh, so it always honours the flags.
open -na "$CHROME" --args \
  --user-data-dir="$PROFILE_DIR" \
  --no-first-run --no-default-browser-check \
  --start-fullscreen \
  --app="$BASE_URL$path"

echo "Opened $BASE_URL$path (Cmd+Q to close)"
