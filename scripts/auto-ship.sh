#!/usr/bin/env bash
# scripts/auto-ship.sh — Push the AI Workspace project to GitHub
# ONLY runs if the user has authenticated via `gh auth login`.
# This is a guarded script. It does not bypass authentication —
# it waits for it, then pushes.

set -euo pipefail

REPO_DIR="$HOME/repos/ai-workspace"
REPO_NAME="ai-workspace"
GITHUB_OWNER="ansygroup"
VISIBILITY="private"

# Guard 1: Is the user authenticated?
if ! gh auth status >/dev/null 2>&1; then
  echo "BLOCKED: gh CLI not authenticated. User must run 'gh auth login' first."
  exit 11
fi

# Guard 2: Does the repo dir exist with a clean working tree?
cd "$REPO_DIR"
if [ -n "$(git status --porcelain)" ]; then
  echo "BLOCKED: Working tree dirty. Commit or stash first."
  exit 12
fi

# Guard 3: Does the GitHub repo exist?
if gh repo view "$GITHUB_OWNER/$REPO_NAME" >/dev/null 2>&1; then
  echo "Repository $GITHUB_OWNER/$REPO_NAME already exists. Skipping create."
else
  echo "Creating $VISIBILITY repository $GITHUB_OWNER/$REPO_NAME..."
  gh repo create "$GITHUB_OWNER/$REPO_NAME" \
    --$VISIBILITY \
    --source=. \
    --remote=origin \
    --description="AI Workspace — production-ready SaaS for AI-assisted work"
fi

# Push
echo "Pushing to origin/main..."
git push -u origin main

# Report
echo ""
echo "=========================================="
echo "✓ PUSHED"
echo "Repo: https://github.com/$GITHUB_OWNER/$REPO_NAME"
echo "Commits: $(git rev-list --count main)"
echo "Branch: $(git branch --show-current)"
echo "Last commit: $(git log -1 --format='%h %s')"
echo "=========================================="
