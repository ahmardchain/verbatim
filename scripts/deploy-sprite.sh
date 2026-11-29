#!/usr/bin/env bash
# Deploy Verbatim onto a Fly.io Sprite. Never prints tokens.
set -euo pipefail
export PATH="${HOME}/.local/bin:${PATH}"
SPRITE_NAME="${SPRITE_NAME:-verbatim}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if ! command -v sprite >/dev/null 2>&1; then
  echo "sprite CLI is not installed" >&2
  exit 1
fi

if [ -z "${SPRITES_TOKEN:-}" ]; then
  echo "SPRITES_TOKEN is not set" >&2
  exit 1
fi

# Tokens from the secret form may include a leading FlyV1 line or stray
# whitespace. A Sprites CLI token is a single line: org-slug/org-id/token-id/token-value.
CLEAN_TOKEN="$(python3 - <<'PY'
import os, sys
t = os.environ.get("SPRITES_TOKEN", "").strip().strip("'\"")
# If several values were pasted, prefer the part that looks like a Sprites CLI token.
parts = [p.strip() for p in t.replace(";", ",").split(",") if p.strip()]
def is_sprites(s: str) -> bool:
    bits = s.split("/")
    return " " not in s and len(bits) >= 4 and all(bits)
chosen = next((p for p in parts if is_sprites(p)), None)
if not chosen:
    sys.exit(2)
print(chosen, end="")
PY
)" || { echo "SPRITES_TOKEN is not a Sprites CLI token (expected org-slug/org-id/token-id/token-value, no spaces)." >&2; exit 1; }

sprite auth setup --token "$CLEAN_TOKEN"
unset CLEAN_TOKEN

if ! sprite list | awk '{print $1}' | grep -qx "$SPRITE_NAME"; then
  sprite create --skip-console "$SPRITE_NAME"
fi
sprite use "$SPRITE_NAME"

# Public demo URL (deprecated alias still works; config is the current command).
sprite config update --url-auth public -s "$SPRITE_NAME" || sprite url update --auth public -s "$SPRITE_NAME"

REMOTE="/home/sprite/verbatim"
sprite exec -s "$SPRITE_NAME" -- mkdir -p "$REMOTE"
# Copy sources, not secrets or local data.
sprite file push -s "$SPRITE_NAME" "$ROOT/package.json" "$REMOTE/package.json"
sprite file push -s "$SPRITE_NAME" "$ROOT/package-lock.json" "$REMOTE/package-lock.json"
sprite file push -s "$SPRITE_NAME" "$ROOT/tsconfig.json" "$REMOTE/tsconfig.json"
for f in "$ROOT"/src/*.ts; do
  sprite file push -s "$SPRITE_NAME" "$f" "$REMOTE/src/$(basename "$f")"
done

sprite exec -s "$SPRITE_NAME" -- bash -lc "cd $REMOTE && npm ci --omit=dev=false"

# Service so the app comes back after a cold wake. Listen on 8080.
sprite exec -s "$SPRITE_NAME" -- bash -lc "cd $REMOTE && (sprite-env services delete web >/dev/null 2>&1 || true) && sprite-env services create web --cmd npx --args \"tsx,src/server.ts\" --dir $REMOTE --env \"PORT=8080,HOST=0.0.0.0,DATA_DIR=$REMOTE/data\" --http-port 8080 --duration 15s"

sprite info -s "$SPRITE_NAME"
echo "Deployed. Open the Sprite URL, click Run the demo, then Restore."
