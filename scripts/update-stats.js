'use strict';

const fs = require('fs');
const path = require('path');

const USERNAME = process.env.GITHUB_USERNAME || 'reddaylight';
const TOKEN = process.env.GITHUB_TOKEN || '';

const LANG_COLORS = {
  JavaScript: '#f7df1e',
  TypeScript: '#3178c6',
  Python: '#3572a5',
  Vue: '#41b883',
  Go: '#00add8',
  Rust: '#dea584',
  Swift: '#f05138',
  HTML: '#e34c26',
  CSS: '#38bdf8',
  Shell: '#89e051',
};

async function ghFetch(url) {
  const headers = {
    'User-Agent': 'reddaylight-profile-stats',
    Accept: 'application/vnd.github+json',
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status}: ${url}`);
  }
  return await res.json();
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderStatsSvg({ publicRepos, totalStars, totalForks, followers, languages, updatedDate }) {
  const topLangs = languages.length > 0
    ? languages.slice(0, 5)
    : [
        { name: 'JavaScript', pct: 48, color: '#38bdf8' },
        { name: 'Python', pct: 28, color: '#818cf8' },
        { name: 'TypeScript', pct: 16, color: '#34d399' },
        { name: 'Shell', pct: 8, color: '#fbbf24' },
      ];

  const barX = 472;
  const barY = 74;
  const barW = 364;
  const barH = 10;

  let curX = barX;
  const barRects = topLangs
    .map((l, idx) => {
      const w = idx === topLangs.length - 1 ? Math.max(4, barX + barW - curX) : Math.max(4, Math.round((l.pct / 100) * barW));
      const rect = `<rect x="${curX}" y="${barY}" width="${w}" height="${barH}" fill="${l.color}"/>`;
      curX += w;
      return rect;
    })
    .join('\n      ');

  const legendItems = topLangs
    .map((l, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = 472 + col * 185;
      const ly = 108 + row * 24;
      return `
      <circle cx="${lx + 5}" cy="${ly - 4}" r="4.5" fill="${l.color}"/>
      <text x="${lx + 16}" y="${ly}" fill="#e2e8f0" font-size="12" font-weight="600">${escapeXml(l.name)}</text>
      <text x="${lx + 160}" y="${ly}" text-anchor="end" fill="#94a3b8" font-size="11.5">${l.pct.toFixed(1)}%</text>`;
    })
    .join('');

  return `<svg width="880" height="192" viewBox="0 0 880 192" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sBg" x1="0" y1="0" x2="880" y2="192" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#070d1c"/>
      <stop offset="100%" stop-color="#0b152a"/>
    </linearGradient>
    <linearGradient id="sBorder" x1="0" y1="0" x2="880" y2="192" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#6366f1" stop-opacity="0.38"/>
    </linearGradient>
    <clipPath id="barClip">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5"/>
    </clipPath>
  </defs>

  <rect x="1" y="1" width="878" height="190" rx="16" fill="url(#sBg)" stroke="url(#sBorder)" stroke-width="1.3"/>
  <line x1="440" y1="22" x2="440" y2="170" stroke="#1e293b" stroke-width="1.2"/>

  <!-- Left Panel: GitHub Telemetry -->
  <text x="34" y="42" fill="#7dd3fc" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12" font-weight="700" letter-spacing="0.08em">GITHUB TELEMETRY</text>
  <text x="412" y="42" text-anchor="end" fill="#64748b" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5">@${escapeXml(USERNAME)}</text>

  <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">
    <!-- Metric 1 -->
    <rect x="34" y="58" width="180" height="50" rx="10" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="48" y="77" fill="#94a3b8" font-size="11">Public Repos</text>
    <text x="48" y="99" fill="#f8fafc" font-size="19" font-weight="700">${publicRepos}</text>

    <!-- Metric 2 -->
    <rect x="228" y="58" width="184" height="50" rx="10" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="242" y="77" fill="#94a3b8" font-size="11">Total Stars</text>
    <text x="242" y="99" fill="#38bdf8" font-size="19" font-weight="700">${totalStars}</text>

    <!-- Metric 3 -->
    <rect x="34" y="118" width="180" height="50" rx="10" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="48" y="137" fill="#94a3b8" font-size="11">Total Forks</text>
    <text x="48" y="159" fill="#a5b4fc" font-size="19" font-weight="700">${totalForks}</text>

    <!-- Metric 4 -->
    <rect x="228" y="118" width="184" height="50" rx="10" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="242" y="137" fill="#94a3b8" font-size="11">Followers</text>
    <text x="242" y="159" fill="#34d399" font-size="19" font-weight="700">${followers}</text>
  </g>

  <!-- Right Panel: Language Breakdown -->
  <text x="472" y="42" fill="#7dd3fc" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12" font-weight="700" letter-spacing="0.08em">LANGUAGE RADAR</text>
  <text x="836" y="42" text-anchor="end" fill="#64748b" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5">SYNCED ${escapeXml(updatedDate)}</text>

  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5" fill="#1e293b"/>
  <g clip-path="url(#barClip)">
      ${barRects}
  </g>

  <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">
    ${legendItems}
  </g>
</svg>
`;
}

async function main() {
  const user = await ghFetch(`https://api.github.com/users/${USERNAME}`);
  const repos = await ghFetch(`https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner`);

  const ownRepos = repos.filter((r) => !r.fork);
  const totalStars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = ownRepos.reduce((sum, r) => sum + (r.forks_count || 0), 0);

  const langBytes = new Map();
  for (const r of ownRepos) {
    if (r.name.toLowerCase() === USERNAME.toLowerCase()) continue;
    try {
      const langs = await ghFetch(r.languages_url);
      for (const [lang, bytes] of Object.entries(langs)) {
        langBytes.set(lang, (langBytes.get(lang) || 0) + bytes);
      }
    } catch {
      if (r.language) {
        langBytes.set(r.language, (langBytes.get(r.language) || 0) + 1);
      }
    }
  }

  const totalLangBytes = Array.from(langBytes.values()).reduce((a, b) => a + b, 0);
  const languages = Array.from(langBytes.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      pct: totalLangBytes > 0 ? (bytes / totalLangBytes) * 100 : 0,
      color: LANG_COLORS[name] || '#38bdf8',
    }));

  const updatedDate = new Date().toISOString().slice(0, 10);
  const svg = renderStatsSvg({
    publicRepos: user.public_repos ?? ownRepos.length,
    totalStars,
    totalForks,
    followers: user.followers ?? 0,
    languages,
    updatedDate,
  });

  const outPath = path.resolve(__dirname, '..', 'assets', 'stats.svg');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, svg, 'utf8');
  console.log(`Updated ${outPath} (repos=${user.public_repos}, stars=${totalStars}, langs=${languages.length})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
