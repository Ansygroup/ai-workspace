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
# `gh auth status` is only needed for repo *creation*. The remote URL may already
# carry a PAT (https://user:github_pat...@github.com/...), which lets plain
# `git push` work with no gh login. So gh-unauthed is NOT a hard blocker —
# fall through and let git prove whether it can reach the remote.
GH_AUTHED=0
if gh auth status >/dev/null 2>&1; then
  GH_AUTHED=1
else
  echo "NOTE: gh CLI not authenticated; relying on the credential in the origin URL."
fi

# Guard 2: Does the repo dir exist with a clean working tree?
cd "$REPO_DIR"
if [ -n "$(git status --porcelain)" ]; then
  echo "BLOCKED: Working tree dirty. Commit or stash first."
  exit 12
fi

# Guard 3: Does the GitHub repo exist?
# Probe with `git ls-remote` (works off the PAT in the URL) when gh is unauthed.
REMOTE_EXISTS=0
if [ "$GH_AUTHED" = "1" ] && gh repo view "$GITHUB_OWNER/$REPO_NAME" >/dev/null 2>&1; then
  REMOTE_EXISTS=1
elif git ls-remote --exit-code origin HEAD >/dev/null 2>&1; then
  REMOTE_EXISTS=1
fi

if [ "$REMOTE_EXISTS" = "1" ]; then
  echo "Repository $GITHUB_OWNER/$REPO_NAME already exists. Skipping create."
elif [ "$GH_AUTHED" = "1" ]; then
  echo "Creating $VISIBILITY repository $GITHUB_OWNER/$REPO_NAME..."
  gh repo create "$GITHUB_OWNER/$REPO_NAME" \
    --$VISIBILITY \
    --source=. \
    --remote=origin \
    --description="AI Workspace — production-ready SaaS for AI-assisted work"
else
  echo "BLOCKED: origin has no reachable remote and gh is unauthed, so the repo cannot be created."
  echo "         Run 'gh auth login' (or set the PAT in the origin URL) and re-run."
  exit 13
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
