#!/bin/bash
# OSIRIS Update and Push
# Commits and pushes changes to tracked site files and account data:
#   data/accounts.json, *.html, scorecards/*.html, css/, js/
# New (untracked) files are NOT added: add those with "git add" first.

cd "$(dirname "$0")/.." || exit 1

PATHS=(data/accounts.json '*.html' 'scorecards/*.html' css js methodology.html)

echo "Checking for changes..."
if git diff --quiet HEAD -- "${PATHS[@]}"; then
  echo "No changes to publish."
  exit 0
fi

echo ""
echo "Changes to publish:"
git diff --stat HEAD -- "${PATHS[@]}"

git add -u -- "${PATHS[@]}"

# Changed account handles (needs Node; falls back to a generic message)
ACCOUNTS_CHANGED=""
HANDLES=""
if ! git diff --cached --quiet -- data/accounts.json; then
  ACCOUNTS_CHANGED=1
  HANDLES=$(node tools/changed-accounts.js 2>/dev/null)
fi

# Changed site files, comma-separated
SITE=$(git diff --cached --name-only -- '*.html' 'scorecards/*.html' css js | paste -sd, - | sed 's/,/, /g')

# Build the commit message
if [ -n "$ACCOUNTS_CHANGED" ]; then
  if [ -n "$HANDLES" ]; then MSG="Update scorecards: $HANDLES"; else MSG="Update scorecards"; fi
  if [ -n "$SITE" ]; then MSG="$MSG; site: $SITE"; fi
else
  MSG="Update site: $SITE"
fi

echo ""
echo "Committing: $MSG"
if ! git commit -m "$MSG"; then
  echo "Commit failed. Nothing was pushed."
  exit 1
fi

echo ""
echo "Pushing to GitHub..."
if ! git push; then
  echo "Push failed. The commit is saved locally; run 'git push' to retry."
  exit 1
fi

echo ""
echo "Done! Changes are on GitHub; the site updates within a minute or two."
