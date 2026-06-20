#!/usr/bin/env bash
set -euo pipefail

REPO_NAME="${REPO_NAME:-xm-calculator-pwa}"
DESCRIPTION="${DESCRIPTION:-XM calculator PWA for Android Chrome}"

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI is not installed."
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "GitHub CLI is not logged in. Run: gh auth login"
  exit 1
fi

GH_USER="$(gh api user --jq .login)"
GH_EMAIL="$(
  gh api user/emails --jq '.[] | select(.primary and .verified) | .email' 2>/dev/null || true
)"

if [ -z "$GH_EMAIL" ]; then
  GH_EMAIL="${GH_USER}@users.noreply.github.com"
fi

if [ ! -d .git ]; then
  git init
fi

git branch -M main
git config user.name "$GH_USER"
git config user.email "$GH_EMAIL"

git add -A

if ! git diff --cached --quiet; then
  git commit -m "Publish XM calculator PWA"
elif ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  echo "There is nothing to commit, and the repository has no commits."
  exit 1
fi

if ! gh repo view "${GH_USER}/${REPO_NAME}" >/dev/null 2>&1; then
  gh repo create "${GH_USER}/${REPO_NAME}" \
    --public \
    --description "$DESCRIPTION" \
    --disable-issues \
    --disable-wiki
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "https://github.com/${GH_USER}/${REPO_NAME}.git"
else
  git remote add origin "https://github.com/${GH_USER}/${REPO_NAME}.git"
fi

git push -u origin main

if ! gh api "repos/${GH_USER}/${REPO_NAME}/pages" >/dev/null 2>&1; then
  gh api -X POST "repos/${GH_USER}/${REPO_NAME}/pages" \
    -F "source[branch]=main" \
    -F "source[path]=/"
else
  gh api -X PUT "repos/${GH_USER}/${REPO_NAME}/pages" \
    -F "source[branch]=main" \
    -F "source[path]=/" >/dev/null
fi

echo "Repository: https://github.com/${GH_USER}/${REPO_NAME}"
echo "PWA URL:    https://${GH_USER}.github.io/${REPO_NAME}/"
