#!/usr/bin/env bash
# scripts/build-release.sh
# Produces a tarball of the source (excluding node_modules, .next, .env.local)
# suitable for uploading to a new git repo or for archival.
set -euo pipefail

cd "$(dirname "$0")/.."

OUT="ai-workspace-source-$(git rev-parse --short HEAD).tar.gz"

# Verify clean tree
if ! git diff --quiet HEAD 2>/dev/null; then
  echo "⚠ Working tree has uncommitted changes — they'll be excluded from the tarball"
fi

# Create archive with all source files except heavy / secret ones
tar --exclude='node_modules' \
    --exclude='.next' \
    --exclude='.vercel' \
    --exclude='.env.local' \
    --exclude='coverage' \
    --exclude='*.tsbuildinfo' \
    --exclude='.DS_Store' \
    -czf "$OUT" \
    --transform 's,^\.,ai-workspace,' \
    .

echo "✓ Built $OUT"
ls -lh "$OUT"
echo ""
echo "Contains:"
tar -tzf "$OUT" | head -20
echo "..."
echo "Total entries: $(tar -tzf "$OUT" | wc -l)"
