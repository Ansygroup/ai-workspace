#!/usr/bin/env bash
# scripts/cron-auto-ship.sh
# This script is intended to be run by a cron job every 5 minutes.
# It checks if the user has authenticated via `gh auth login` (by looking for a token in the hosts file)
# and, if so, pushes the AI Workspace repository to GitHub.

set -euo pipefail

# === Configuration ===
REPO_DIR="$HOME/repos/ai-workspace"
REPO_NAME="ai-workspace"
GITHUB_OWNER="ansygroup"
VISIBILITY="private"
HOSTS_FILE="$HOME/.config/gh/hosts.yml"
LOG_FILE="$REPO_DIR/auto-ship.log"

# Function to log with timestamp
log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $@" >> "$LOG_FILE"
}

# Hermes runs the job's `script:` path from its OWN copy under
# $LOCALAPPDATA/hermes/scripts/, not from the repo. That copy silently drifts:
# a fix committed to the repo never reaches the copy cron actually executes,
# which is how the 2026-10-03 exit-1 regression (fixed in the repo at 06:19,
# still failing at 08:14) happened. Detect the drift loudly and re-sync, so the
# executed script can never again lag the repo version.
SELF="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
SOURCE_OF_TRUTH="$REPO_DIR/scripts/cron-auto-ship.sh"
if [ -f "$SOURCE_OF_TRUTH" ] && ! diff -q "$SELF" "$SOURCE_OF_TRUTH" >/dev/null 2>&1; then
  if cp "$SOURCE_OF_TRUTH" "$SELF" 2>/dev/null; then
    chmod +x "$SELF" 2>/dev/null || true
    log "DRIFT: cron copy was stale; re-synced from $SOURCE_OF_TRUTH"
  else
    log "DRIFT: cron copy differs from $SOURCE_OF_TRUTH and could not be re-synced"
  fi
fi

# Retry a network command. github.com:443 drops ~25% of connections from this
# host ("Failed to connect ... after 21s"), so a single attempt is not a verdict.
# Backoff 5/10/20/40s. Returns the last exit code.
retry_net() {
  local rc=1 attempt=1 max=4 delay=5
  while [ "$attempt" -le "$max" ]; do
    # Run via `cmd || rc=$?` because an `if` with no else resets $? to 0 on a
    # false condition, which would log a bogus rc=0 for a genuine failure.
    local rc=0
    "$@" || rc=$?
    if [ "$rc" -eq 0 ]; then return 0; fi
    if [ "$attempt" -eq "$max" ]; then break; fi
    log "NETRETRY: attempt $attempt/$max failed (rc=$rc), sleeping ${delay}s"
    sleep "$delay"
    delay=$((delay * 2))
    attempt=$((attempt + 1))
  done
  return $rc
}

# Change to the repo directory
cd "$REPO_DIR" || { log "ERROR: Cannot change to $REPO_DIR"; exit 1; }

# Can we reach origin with plain git? The origin URL may already embed a
# github_pat credential, which is enough to push without any gh login.
# Only this probe is required to succeed; gh auth is only needed to CREATE
# the repo (see the gh branch below).
# Network blips are NOT auth failures: they must not surface as exit 1, because
# an unreachable host on the next 5-minute tick will retry anyway.
if ! retry_net git ls-remote --exit-code origin HEAD >/dev/null 2>&1; then
  log "WAITING: origin still unreachable after retries (network/auth unresolved; retry next tick)"
  exit 0
fi

# Export a GITHUB_TOKEN if gh happens to be logged in — needed only for
# `gh repo view` / `gh repo create`. Absent is fine; git does the pushing.
if [[ -f "$HOSTS_FILE" ]]; then
  TOKEN=$(grep -A2 'github.com:' "$HOSTS_FILE" | grep 'oauth_token:' | awk '{print $2}' | tr -d '\"') || true
  if [[ -n "$TOKEN" ]]; then
    export GITHUB_TOKEN="$TOKEN"
  else
    log "NOTE: no oauth_token for github.com in $HOSTS_FILE; using the origin URL credential"
  fi
else
  log "NOTE: $HOSTS_FILE not found; using the origin URL credential"
fi

if ! gh auth status >/dev/null 2>&1; then
  log "NOTE: gh CLI unauthed — repo creation unavailable, push still works via git"
fi

# Now, check if the repository exists. `gh repo view` needs a gh login; when gh
# is unauthed we rely on the ls-remote probe above (which already succeeded,
# so the repo definitely exists) and skip creation entirely.
GH_AUTHED=0
if gh auth status >/dev/null 2>&1; then
  GH_AUTHED=1
fi

if [ "$GH_AUTHED" = "1" ] && gh repo view "$GITHUB_OWNER/$REPO_NAME" >/dev/null 2>&1; then
  log "INFO: Repository $GITHUB_OWNER/$REPO_NAME already exists"
elif [ "$GH_AUTHED" = "1" ]; then
  log "INFO: Creating repository $GITHUB_OWNER/$REPO_NAME ($VISIBILITY)"
  if ! gh repo create "$GITHUB_OWNER/$REPO_NAME" --$VISIBILITY --source=. --remote=origin --description="AI Workspace — production-ready SaaS for AI-assisted work" >/dev/null 2>&1; then
    log "ERROR: Failed to create repository"
    exit 1
  fi
else
  log "INFO: gh unauthed; origin is reachable, so repo exists — skipping create"
fi

# Push the code
log "INFO: Pushing to origin/main"
PUSH_OUT=$(mktemp)
if retry_net git push -u origin main >"$PUSH_OUT" 2>&1; then
  rm -f "$PUSH_OUT"
  log "SUCCESS: Push completed"
  REPO_URL="https://github.com/$GITHUB_OWNER/$REPO_NAME"
  if [ "$GH_AUTHED" = "1" ]; then
    REPO_URL=$(gh repo view "$GITHUB_OWNER/$REPO_NAME" --json url -q '.url' 2>/dev/null || echo "$REPO_URL")
  fi
  log "REPO_URL: $REPO_URL"
  # Remove the cron job (we need to know the job id; we'll pass it as an argument or we can try to remove by name?)
  # Since we don't have the job id here, we cannot remove the cron job from within the script.
  # Instead, we will exit with a special code and let the agent remove the cron job when it sees the success log.
  exit 0
else
  # Keep the actual git error in the log so a failure is diagnosable, but stay
  # non-fatal: the next 5-minute tick retries and a blip must not spam failures.
  log "ERROR: Push failed after retries"
  while IFS= read -r line; do log "  git: $line"; done < "$PUSH_OUT"
  rm -f "$PUSH_OUT"
  exit 0
fi