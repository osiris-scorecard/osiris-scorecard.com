@echo off
setlocal EnableDelayedExpansion
REM OSIRIS Update and Push
REM Commits and pushes changes to tracked site files and account data:
REM   data/accounts.json, *.html, scorecards/*.html, css/, js/
REM New (untracked) files are NOT added: add those with "git add" first.

cd /d "%~dp0\.."

set PATHS=data/accounts.json *.html scorecards/*.html css js methodology.html

echo Checking for changes...
git diff --quiet HEAD -- %PATHS%
if !errorlevel! == 0 (
  echo No changes to publish.
  exit /b 0
)

echo.
echo Changes to publish:
git diff --stat HEAD -- %PATHS%

git add -u -- %PATHS%

REM Changed account handles (needs Node; falls back to a generic message)
set ACCOUNTS_CHANGED=
set HANDLES=
git diff --cached --quiet -- data/accounts.json
if !errorlevel! neq 0 (
  set ACCOUNTS_CHANGED=1
  for /f "usebackq delims=" %%h in (`node tools\changed-accounts.js 2^>nul`) do set HANDLES=%%h
)

REM Changed site files
set SITE=
for /f "delims=" %%f in ('git diff --cached --name-only -- *.html scorecards/*.html css js') do (
  if defined SITE (set SITE=!SITE!, %%f) else (set SITE=%%f)
)

REM Build the commit message
set MSG=
if defined ACCOUNTS_CHANGED (
  if defined HANDLES (set MSG=Update scorecards: !HANDLES!) else (set MSG=Update scorecards)
  if defined SITE set MSG=!MSG!; site: !SITE!
) else (
  set MSG=Update site: !SITE!
)

echo.
echo Committing: !MSG!
git commit -m "!MSG!"
if errorlevel 1 (
  echo Commit failed. Nothing was pushed.
  exit /b 1
)

echo.
echo Pushing to GitHub...
git push
if errorlevel 1 (
  echo Push failed. The commit is saved locally; run "git push" to retry.
  exit /b 1
)

echo.
echo Done. Changes are on GitHub; the site updates within a minute or two.
