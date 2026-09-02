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

# Change to the repo directory
cd "$REPO_DIR" || { log "ERROR: Cannot change to $REPO_DIR"; exit 1; }

# Check if the hosts file exists and has a token for github.com
if [[ ! -f "$HOSTS_FILE" ]]; then
  log "WAITING: $HOSTS_FILE not found"
  exit 0
fi

# Extract the oauth token for github.com from the hosts file
# The file is in YAML format. We look for: github.com: { oauth_token: ... }
TOKEN=$(grep -A2 'github.com:' "$HOSTS_FILE" | grep 'oauth_token:' | awk '{print $2}' | tr -d '\"') || true

if [[ -z "$TOKEN" ]]; then
  log "WAITING: No oauth token found for github.com in $HOSTS_FILE"
  exit 0
fi

# Set the token as an environment variable for gh CLI
export GITHUB_TOKEN="$TOKEN"

# Test the token by trying to get the authenticated user
if ! gh api user >/dev/null 2>&1; then
  log "WAITING: Token invalid or expired"
  exit 0
fi

# Token is valid. Now, check if the repository exists.
if gh repo view "$GITHUB_OWNER/$REPO_NAME" >/dev/null 2>&1; then
  log "INFO: Repository $GITHUB_OWNER/$REPO_NAME already exists"
else
  log "INFO: Creating repository $GITHUB_OWNER/$REPO_NAME ($VISIBILITY)"
  if ! gh repo create "$GITHUB_OWNER/$REPO_NAME" --$VISIBILITY --source=. --remote=origin --description="AI Workspace — production-ready SaaS for AI-assisted work" >/dev/null 2>&1; then
    log "ERROR: Failed to create repository"
    exit 1
  fi
fi

# Push the code
log "INFO: Pushing to origin/main"
if git push -u origin main >/dev/null 2>&1; then
  log "SUCCESS: Push completed"
  # Get the repo URL for logging (optional)
  REPO_URL=$(gh repo view "$GITHUB_OWNER/$REPO_NAME" --json url -q '.url')
  log "REPO_URL: $REPO_URL"
  # Remove the cron job (we need to know the job id; we'll pass it as an argument or we can try to remove by name?)
  # Since we don't have the job id here, we cannot remove the cron job from within the script.
  # Instead, we will exit with a special code and let the agent remove the cron job when it sees the success log.
  exit 0
else
  log "ERROR: Push failed"
  exit 1
fi