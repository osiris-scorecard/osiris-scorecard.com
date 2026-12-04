# OSIRIS — osiris-scorecard.com

Open Source Intelligence Reliability & Integrity Scorecard.

A static site (vanilla HTML/CSS/JS, no build step, no dependencies) hosted on GitHub Pages.

## Structure

```
├── index.html              Homepage (shows the most recently updated scorecards)
├── scorecards.html         Searchable directory with grade and language filters
├── about.html              About page
├── methodology.html        Full methodology
├── donate.html             Donate page
├── CNAME                   Custom domain config (do not delete)
├── css/
│   └── style.css           All styling
├── js/
│   └── main.js             Shared helpers: grade status, transparency tiers, card building
├── data/
│   └── accounts.json       ← All account data lives here (the only data source)
├── scorecards/
│   └── view.html           Renders any scorecard: scorecards/view.html?id=<account id>
└── tools/
    ├── update-and-push.bat Commit and push data + site changes (Windows)
    ├── update-and-push.sh  Same, for Git Bash / macOS / Linux
    └── changed-accounts.js Lists changed account handles for the commit message
```

There are no per-account HTML files: every scorecard is rendered by `scorecards/view.html`
from `data/accounts.json`.

## Adding or updating an account

1. The review workflow writes the account into `data/accounts.json`. Don't hand-edit entries.
2. Check the result locally if you like: `python3 -m http.server 8000` from the repo root, then
   open `http://localhost:8000/scorecards/view.html?id=<id>`.
3. Run `tools/update-and-push.bat` (Windows) or `tools/update-and-push.sh` (Git Bash).
   It commits changes to `data/accounts.json` and the tracked site files, then pushes.
   GitHub Pages updates within a minute or two.

The scripts only commit files git already tracks. Add any brand-new file with `git add` first.
Local backups (`data/accounts.backup-*.json`, `scorecards/*.backup-*.html`) are ignored by git.

## Account JSON format

`data/accounts.json` is an array with one object per account. Fields marked *optional* may be
missing on older entries; the site renders cleanly without them.

```json
{
  "id": "example-account",
  "handle": "@ExampleAccount",
  "displayName": "Example Account",
  "cis": "B-",
  "cisDescriptor": "Good",
  "gradeStatus": "FULL",
  "verifiableClaims": 18,
  "unverifiableShare": 0.28,
  "factualityScore": 9.3,
  "sourceTransparency": 0.51,
  "positionTags": [],
  "totalPosts": 25,
  "pendingPosts": 0,
  "lastUpdated": "19 Nov 2026",
  "summary": "Short summary shown on the card.",
  "scoreBreakdown": [
    { "label": "Factual accuracy", "rating": "High", "text": "Explanation…" }
  ],
  "autoFlags": [],
  "manualFlags": [],
  "frequentSources": [
    { "name": "UKMTO", "count": 2, "type": "Operational safety notice" },
    { "name": "Own alert service", "count": 16, "type": "", "ownService": true }
  ],
  "relatedAccounts": ["@UK_MTO", { "handle": "@centcom", "count": 3 }],
  "languages": [ { "language": "English", "posts": 58 }, { "language": "French", "posts": 42 } ],
  "sourceBasis": {
    "basis": "SNAPSHOT",
    "postCount": 100,
    "reviewedOutsideWindow": 25,
    "from": "2026-11-28T23:00:32Z",
    "to": "2026-12-04T14:52:57Z",
    "fetchedAt": "2026-12-04"
  }
}
```

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unique slug; used in `view.html?id=` |
| `handle` | string | `@handle` on X |
| `displayName` | string | Falls back to the handle |
| `cis` | string or `null` | CIS grade, e.g. `"B-"`. `null` when not graded |
| `cisDescriptor` | string | e.g. `"Good"`, `"Poor"`. Empty when not graded |
| `gradeStatus` | string, *optional* | `FULL` (10+ verifiable claims), `PROVISIONAL` (5–9, shown greyed), `NOT_GRADED` (<5). Missing = `FULL` |
| `verifiableClaims` | integer, *optional* | Number of claims the factuality score rests on |
| `unverifiableShare` | number 0–1, *optional* | Share of resolved claims that couldn't be independently verified |
| `factualityScore` | number 0–10 or `null` | `null` when not graded |
| `sourceTransparency` | number 0–1 | The site derives the tier: Full ≥0.8, High ≥0.6, Moderate ≥0.4, Low ≥0.2, else Opaque |
| `positionTags` | string[] | Position and stance tags |
| `totalPosts` | integer | Posts reviewed |
| `pendingPosts` | integer | Posts pending verification |
| `lastUpdated` | string | Display date, e.g. `"19 Nov 2026"` |
| `summary` | string | Shown on the card |
| `scoreBreakdown` | `{label, rating, text}[]` | Shown on the scorecard page (a plain string is still accepted) |
| `autoFlags`, `manualFlags` | string[] | Flag pills |
| `frequentSources` | `{name, count, type, ownService?}[]` | Source profile (top 8). `ownService: true` marks the account's own service — *`ownService` optional* |
| `relatedAccounts` | array, *optional* | Linked accounts: `"@handle"` strings and/or `{handle, count}` objects (top 8) |
| `languages` | `{language, posts}[]`, *optional* | Languages posted in; shown as shares on the scorecard and used by the directory filter |
| `sourceBasis` | object, *optional* | What the source profile is drawn from. `basis`: `SNAPSHOT` (`postCount`, `reviewedOutsideWindow`, `from`, `to`, `fetchedAt`) or `BLOCK` (`postCount` only) |

## Hosting

Hosted on GitHub Pages with custom domain `osiris-scorecard.com`.
The `CNAME` file must remain in the root — do not delete it.
