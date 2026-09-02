#!/usr/bin/env bash
# scripts/push-remote.sh
# Push the local git repo to a remote URL (e.g. https://github.com/user/repo.git).
#
# Usage:
#   bash scripts/push-remote.sh <remote-url>
#   bash scripts/push-remote.sh https://github.com/ansygroup/ai-workspace.git
#
# Authentication:
#   - If the URL has user@ (e.g. https://x-access-token:TOKEN@github.com/...),
#     the token is embedded; no extra prompt.
#   - Otherwise, the system git credential helper handles it.
#
# This script does NOT log tokens. The URL is only echoed at the start.

set -euo pipefail

cd "$(dirname "$0")/.."

if [ $# -lt 1 ]; then
  echo "Usage: $0 <remote-url>"
  echo "Example: $0 https://github.com/ansygroup/ai-workspace.git"
  exit 1
fi

URL="$1"
SAFE_URL="${URL//:*@/:***@}"  # mask any embedded token in display

echo "→ Remote: $SAFE_URL"

# Add remote if not already set
if git remote get-url origin >/dev/null 2>&1; then
  EXISTING=$(git remote get-url origin)
  if [ "$EXISTING" != "$URL" ]; then
    echo "→ Updating existing remote 'origin' from $EXISTING to $SAFE_URL"
    git remote set-url origin "$URL"
  else
    echo "→ Remote 'origin' already set to $SAFE_URL"
  fi
else
  echo "→ Adding remote 'origin'"
  git remote add origin "$URL"
fi

echo "→ Pushing main branch…"
git push -u origin main

echo ""
echo "✓ Push complete"
echo "Verify at: ${URL%.git}"
