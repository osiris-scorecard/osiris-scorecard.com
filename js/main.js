// OSIRIS — main.js

// Nav scroll behaviour
const nav = document.getElementById('nav');
if (nav) {
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  });
}

// Mobile hamburger menu
const navToggle = document.querySelector('.nav-toggle');
if (navToggle) {
  navToggle.addEventListener('click', () => {
    const navEl = navToggle.closest('.nav');
    const expanded = navEl.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', expanded);
  });
}

// Active nav link
(function() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === page || (page === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
})();

// Grade status — FULL (10+ verifiable claims), PROVISIONAL (5–9) or NOT_GRADED (<5).
// A missing or unrecognised gradeStatus is treated as FULL.
function gradeStatusOf(a) {
  const s = (a && typeof a.gradeStatus === 'string') ? a.gradeStatus.trim().toUpperCase() : '';
  return (s === 'PROVISIONAL' || s === 'NOT_GRADED') ? s : 'FULL';
}

// True when a value is a usable numeric score (null, '' and NaN are not)
function isScore(v) {
  return typeof v === 'number' && isFinite(v);
}

// Grade letter (A–F) used by the grade filter, or null when the account has no grade
function gradeLetter(a) {
  if (gradeStatusOf(a) === 'NOT_GRADED') return null;
  const cis = (a && typeof a.cis === 'string') ? a.cis.trim() : '';
  return cis ? cis.charAt(0).toUpperCase() : null;
}

// Tooltip text for provisional grades and scores
function provisionalTitle(a) {
  const n = a && Number.isInteger(a.verifiableClaims) ? a.verifiableClaims : null;
  return n !== null
    ? `Provisional: based on ${n} independently verifiable claim${n === 1 ? '' : 's'}`
    : 'Provisional: based on a limited set of independently verifiable claims';
}

// Grade colour class. Takes the account object (a bare CIS string is still accepted).
// Never throws on a null grade.
function gradeClass(a) {
  const acct = (a && typeof a === 'object') ? a : { cis: a };
  if (gradeStatusOf(acct) !== 'FULL') return 'grade-provisional';
  const letter = gradeLetter(acct);
  if (!letter) return 'grade-provisional';
  if (letter === 'A') return 'grade-a';
  if (letter === 'B') return 'grade-b';
  if (letter === 'C') return 'grade-c';
  if (letter === 'D') return 'grade-d';
  return 'grade-f';
}

// ── Optional-field helpers (all fields below may be missing on older entries) ──

// "4 Dec 2026" from an ISO timestamp, in UTC. Returns '' for a missing or invalid date.
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function utcDateParts(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return { day: d.getUTCDate(), month: MONTHS_SHORT[d.getUTCMonth()], year: d.getUTCFullYear() };
}
function formatUtcDate(iso) {
  const p = utcDateParts(iso);
  return p ? `${p.day} ${p.month} ${p.year}` : '';
}
// "28 Nov – 4 Dec 2026" (year shown once when both dates share it)
function formatUtcRange(fromIso, toIso) {
  const f = utcDateParts(fromIso), t = utcDateParts(toIso);
  if (f && t) return f.year === t.year
    ? `${f.day} ${f.month} – ${t.day} ${t.month} ${t.year}`
    : `${f.day} ${f.month} ${f.year} – ${t.day} ${t.month} ${t.year}`;
  return f ? formatUtcDate(fromIso) : t ? formatUtcDate(toIso) : '';
}

// One-line note describing what the source profile is drawn from, or '' when unknown
function sourceBasisNote(sb) {
  if (!sb || typeof sb !== 'object') return '';
  const n = Number.isInteger(sb.postCount) && sb.postCount > 0 ? sb.postCount : null;
  const basis = typeof sb.basis === 'string' ? sb.basis.toUpperCase() : '';
  if (basis === 'BLOCK') {
    return n ? `Based on the ${n} reviewed post${n === 1 ? '' : 's'}.` : '';
  }
  if (basis === 'SNAPSHOT') {
    const range = formatUtcRange(sb.from, sb.to);
    const extra = Number.isInteger(sb.reviewedOutsideWindow) && sb.reviewedOutsideWindow > 0
      ? ` and ${sb.reviewedOutsideWindow} manually reviewed post${sb.reviewedOutsideWindow === 1 ? '' : 's'}` : '';
    return `Based on the account's ${n ? `${n} ` : ''}most recent post${n === 1 ? '' : 's'}${range ? ` (${range})` : ''}${extra}.`;
  }
  return '';
}

// Linked accounts: accepts plain "@handle" strings and {handle, count} objects
function normaliseRelatedAccounts(list) {
  return (Array.isArray(list) ? list : []).map(item => {
    if (typeof item === 'string') return { handle: item.trim(), count: null };
    if (item && typeof item.handle === 'string') {
      return { handle: item.handle.trim(), count: isScore(item.count) ? item.count : null };
    }
    return null;
  }).filter(r => r && r.handle);
}

// Case-insensitive handle key: "@UK_MTO" and "uk_mto" match
function handleKey(h) {
  return String(h || '').trim().replace(/^@/, '').toLowerCase();
}

// Languages as [{language, pct}] ordered by share (pct is null when post counts are missing)
function languageShares(a) {
  const langs = (a && Array.isArray(a.languages) ? a.languages : [])
    .filter(l => l && typeof l.language === 'string' && l.language.trim())
    .map(l => ({ language: l.language.trim(), posts: isScore(l.posts) && l.posts > 0 ? l.posts : 0 }));
  const total = langs.reduce((sum, l) => sum + l.posts, 0);
  return langs
    .map(l => ({ language: l.language, pct: total > 0 ? Math.round((l.posts / total) * 100) : null }))
    .sort((x, y) => (y.pct || 0) - (x.pct || 0));
}

// Factuality bar colour (0–10 scale)
function factBarColor(score) {
  if (score >= 8) return 'var(--primary-light)';
  if (score >= 6) return 'var(--accent)';
  if (score >= 4) return 'var(--warning)';
  return 'var(--danger)';
}

// Source transparency — the data holds a number only (sourceTransparency, 0–1).
// The site derives the tier wording and the filled segments from it:
// five equal bands, one per bar segment.
const TRANSPARENCY_TIERS = [
  { min: 0.8, label: 'Full', segments: 5 },
  { min: 0.6, label: 'High', segments: 4 },
  { min: 0.4, label: 'Moderate', segments: 3 },
  { min: 0.2, label: 'Low', segments: 2 },
  { min: 0, label: 'Opaque', segments: 1 },
];

function transparencyTier(value) {
  if (value === null || value === undefined || value === '' || isNaN(Number(value))) return null;
  const v = Number(value);
  return TRANSPARENCY_TIERS.find(t => v >= t.min) || TRANSPARENCY_TIERS[TRANSPARENCY_TIERS.length - 1];
}

function transparencyLabel(value) {
  const t = transparencyTier(value);
  return t ? t.label : '';
}

// Build segmented bar HTML from the numeric sourceTransparency value
function buildSegBar(value, compact) {
  const t = transparencyTier(value);
  const filled = t ? t.segments : 0;
  const cls = compact ? 'seg-bar seg-bar-sm' : 'seg-bar';
  let html = `<div class="${cls}">`;
  for (let i = 0; i < 5; i++) {
    html += `<div class="seg-bar-segment${i < filled ? ' filled' : ''}"></div>`;
  }
  html += '</div>';
  return html;
}

// Factuality bar width as percentage (score is 0–10)
function factBarWidth(score) {
  return (score / 10) * 100;
}

// Build a scorecard card element (HTML string)
function buildCard(a) {
  const status = gradeStatusOf(a);
  const gc = gradeClass(a);
  const tags = (a.positionTags || []).map(t => `<span class="tag">${t}</span>`).join('');
  const handle = a.handle || '';
  const handleClean = handle.replace('@', '');
  const avatarUrl = `https://unavatar.io/twitter/${handleClean}`;
  const displayName = a.displayName || handle;
  const autoFlagCount = (a.autoFlags || []).length;
  const total = isScore(a.totalPosts) ? a.totalPosts : null;
  const pending = isScore(a.pendingPosts) ? a.pendingPosts : 0;

  // Grade badge and factuality row for each grade status
  let badgeHTML, factLabelHTML, factBarHTML;
  if (status === 'FULL') {
    // Missing cis or factualityScore renders as "–" rather than "undefined"/"null"
    badgeHTML = `<div class="grade-badge ${gc}">${gradeLetter(a) !== null ? a.cis : '–'}</div>`;
    if (isScore(a.factualityScore)) {
      const color = factBarColor(a.factualityScore);
      factLabelHTML = `<span>${a.factualityScore} / 10</span>`;
      factBarHTML = `<div class="fact-bar">
        <div class="fact-bar-fill" style="width:${factBarWidth(a.factualityScore)}%; background:${color};"></div>
      </div>`;
    } else {
      factLabelHTML = `<span>–</span>`;
      factBarHTML = `<div class="fact-bar"></div>`;
    }
  } else {
    const provisional = status === 'PROVISIONAL';
    const hasGrade = provisional && gradeLetter(a) !== null;
    const hasScore = provisional && isScore(a.factualityScore);
    const tip = provisional ? provisionalTitle(a) : '';
    badgeHTML = `<div class="grade-badge-stack"${tip ? ` title="${tip}"` : ''}>
          <div class="grade-badge ${gc}">${hasGrade ? a.cis : '–'}</div>
          <span class="grade-status-label">${hasGrade ? 'Provisional' : 'Not graded'}</span>
        </div>`;
    if (hasScore) {
      factLabelHTML = `<span class="fact-value-provisional" title="${tip}">${a.factualityScore} / 10 · provisional</span>`;
      factBarHTML = `<div class="fact-bar" title="${tip}">
        <div class="fact-bar-fill fact-bar-fill-provisional" style="width:${factBarWidth(a.factualityScore)}%;"></div>
      </div>`;
    } else {
      factLabelHTML = `<span class="fact-value-provisional">Not assessable</span>`;
      factBarHTML = `<div class="fact-bar"></div>`;
    }
  }

  return `
  <a class="scorecard-card" href="scorecards/view.html?id=${a.id}" style="display: flex; flex-direction: column;">
    <div>
      <div class="card-top">
        <div style="display: flex; align-items: center; gap: 0.75rem; flex: 1;">
          <img src="${avatarUrl}" alt="${handle}" class="card-avatar" style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover; flex-shrink: 0;">
          <div style="min-width: 0;">
            <div class="card-name">${displayName}</div>
            <div class="card-handle">${handle}</div>
          </div>
        </div>
        ${badgeHTML}
      </div>
      <div class="fact-bar-label">
        <span>Factuality</span>
        ${factLabelHTML}
      </div>
      ${factBarHTML}
      <div style="margin-top: 0.6rem;">
        <div class="fact-bar-label">
          <span>Source Transparency</span>
          <span>${transparencyLabel(a.sourceTransparency)}</span>
        </div>
        ${buildSegBar(a.sourceTransparency, true)}
      </div>
      ${autoFlagCount > 0 ? `<div style="margin-top: 0.6rem;"><span class="flag-pill flag-auto">${autoFlagCount} flag${autoFlagCount > 1 ? 's' : ''}</span></div>` : ''}
      ${a.summary ? `<div class="card-summary">${a.summary}</div>` : ''}
      ${tags ? `<div class="card-tags">${tags}</div>` : ''}
    </div>
    <div class="card-footer" style="margin-top: auto;">
      <div class="card-posts">${total !== null ? `Based on ${total - pending} of ${total} posts${pending > 0 ? ` · ${pending} pending` : ''}` : ''}</div>
      <div class="card-updated">${a.lastUpdated ? `Updated ${a.lastUpdated}` : ''}</div>
    </div>
  </a>`;
}
