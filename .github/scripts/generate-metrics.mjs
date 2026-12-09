#!/usr/bin/env node
/**
 * Generates self-hosted Developer Atelier GitHub analytics SVGs
 * (assets/stats-dark.svg and assets/stats-light.svg).
 *
 * Modes:
 *  1. Live GraphQL (when GITHUB_TOKEN is provided in GitHub Actions)
 *  2. Live Public Fallback (GitHub REST + public profile/contributions HTML if GraphQL fails or token is absent)
 *  3. Explicit --seed (deterministic offline snapshot only when --seed flag is passed)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..", "..");
const ASSETS_DIR = path.join(ROOT_DIR, "assets");

const USERNAME = process.env.GITHUB_REPOSITORY_OWNER || "saifulahnmsajed";
const TOKEN = process.env.GITHUB_TOKEN || "";
const FORCE_SEED = process.argv.includes("--seed");
const REQUEST_TIMEOUT_MS = 15000;

const LANG_COLORS = {
  TypeScript: "#3178C6",
  JavaScript: "#F1E05A",
  Python: "#3572A5",
  "C++": "#F34B7D",
  Java: "#B07219",
  HTML: "#E34C26",
  CSS: "#563D7C",
  SCSS: "#C6538C",
  Shell: "#89E051",
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_INDEX = Object.fromEntries(MONTH_NAMES.map((m, i) => [m.toLowerCase(), i]));

function getVerifiedSeedMetrics() {
  return {
    username: USERNAME,
    totalContributions: 255,
    publicRepos: 33,
    followers: 3,
    totalStars: 0,
    totalForks: 1,
    langUnit: "By Repo",
    sourceLabel: "Snapshot · Seed",
    monthly: [
      { label: "Jan", count: 0 },
      { label: "Feb", count: 0 },
      { label: "Mar", count: 4 },
      { label: "Apr", count: 0 },
      { label: "May", count: 6 },
      { label: "Jun", count: 10 },
      { label: "Jul", count: 0 },
      { label: "Aug", count: 0 },
      { label: "Sep", count: 6 },
      { label: "Oct", count: 0 },
      { label: "Nov", count: 162 },
      { label: "Dec", count: 67 },
    ],
    languages: [
      { name: "HTML", value: 10, color: LANG_COLORS.HTML },
      { name: "CSS / SCSS", value: 4, color: LANG_COLORS.CSS },
      { name: "JavaScript", value: 2, color: LANG_COLORS.JavaScript },
      { name: "TypeScript", value: 1, color: LANG_COLORS.TypeScript },
      { name: "Python", value: 1, color: LANG_COLORS.Python },
      { name: "C++", value: 1, color: LANG_COLORS["C++"] },
    ],
  };
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveGraphQLMetrics() {
  if (!TOKEN) {
    throw new Error("GITHUB_TOKEN is not set.");
  }

  let cursor = null;
  let hasNextPage = true;
  let userSnapshot = null;
  const repoNodes = [];

  const query = `
    query($login: String!, $after: String) {
      user(login: $login) {
        followers { totalCount }
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
        repositories(first: 100, after: $after, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            stargazerCount
            forkCount
            languages(first: 8, orderBy: {field: SIZE, direction: DESC}) {
              edges {
                size
                node { name color }
              }
            }
          }
        }
      }
    }
  `;

  while (hasNextPage) {
    const res = await fetchWithTimeout("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "saifulahnmsajed-profile-metrics",
      },
      body: JSON.stringify({ query, variables: { login: USERNAME, after: cursor } }),
    });

    if (!res.ok) {
      throw new Error(`GitHub GraphQL HTTP ${res.status} ${res.statusText}`);
    }

    const json = await res.json();
    if (json.errors?.length || !json.data?.user) {
      throw new Error(`GraphQL errors: ${JSON.stringify(json.errors || "missing user")}`);
    }

    const u = json.data.user;
    if (!userSnapshot) userSnapshot = u;
    repoNodes.push(...(u.repositories.nodes || []));
    hasNextPage = Boolean(u.repositories.pageInfo?.hasNextPage);
    cursor = u.repositories.pageInfo?.endCursor || null;
  }

  const calendar = userSnapshot.contributionsCollection?.contributionCalendar;
  if (!calendar || !Array.isArray(calendar.weeks)) {
    throw new Error("GraphQL contributionCalendar missing or restricted.");
  }

  const monthBuckets = new Map();
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays || []) {
      const ym = day.date.slice(0, 7);
      monthBuckets.set(ym, (monthBuckets.get(ym) || 0) + day.contributionCount);
    }
  }

  const sortedMonths = [...monthBuckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([ym, count]) => ({
      label: MONTH_NAMES[Number(ym.slice(5, 7)) - 1] || ym,
      count,
    }));

  let totalStars = 0;
  let totalForks = 0;
  const langMap = new Map();

  for (const repo of repoNodes) {
    totalStars += repo.stargazerCount || 0;
    totalForks += repo.forkCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const prev = langMap.get(name) || {
        name,
        value: 0,
        color: edge.node.color || LANG_COLORS[name] || "#0EA5E9",
      };
      prev.value += edge.size;
      langMap.set(name, prev);
    }
  }

  const languages = [...langMap.values()]
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  return {
    username: USERNAME,
    totalContributions: calendar.totalContributions,
    publicRepos: userSnapshot.repositories.totalCount,
    followers: userSnapshot.followers.totalCount,
    totalStars,
    totalForks,
    langUnit: "By Bytes",
    sourceLabel: `Synced ${new Date().toISOString().slice(0, 10)} · GraphQL`,
    monthly: sortedMonths.length ? sortedMonths : [{ label: "Now", count: 0 }],
    languages: languages.length ? languages : [{ name: "None", value: 1, color: "#64748B" }],
  };
}

async function fetchPublicHtmlMetrics() {
  const headers = { "User-Agent": "saifulahnmsajed-profile-metrics" };

  // 1. Public contributions calendar
  const contribRes = await fetchWithTimeout(`https://github.com/users/${USERNAME}/contributions`, { headers });
  if (!contribRes.ok) {
    throw new Error(`Public contributions fetch failed: HTTP ${contribRes.status}`);
  }
  const contribHtml = await contribRes.text();

  const totalMatch = contribHtml.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const totalContributions = totalMatch ? Number(totalMatch[1].replaceAll(",", "")) : 0;

  // Map component id -> date
  const idToYm = new Map();
  const tdRegex = /<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="(contribution-day-component-[^"]+)"|<td[^>]*id="(contribution-day-component-[^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"/g;
  for (const m of contribHtml.matchAll(tdRegex)) {
    const date = m[1] || m[4];
    const id = m[2] || m[3];
    if (date && id) idToYm.set(id, date.slice(0, 7));
  }

  const ymBuckets = new Map();
  for (const ym of idToYm.values()) {
    if (!ymBuckets.has(ym)) ymBuckets.set(ym, 0);
  }

  const tipRegex = /for="(contribution-day-component-[^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  for (const m of contribHtml.matchAll(tipRegex)) {
    const id = m[1];
    const txt = m[2].trim();
    const ym = idToYm.get(id);
    const numMatch = txt.match(/^(\d+)\s+contribution/i);
    if (ym && numMatch) {
      ymBuckets.set(ym, (ymBuckets.get(ym) || 0) + Number(numMatch[1]));
    }
  }

  let monthly = [...ymBuckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([ym, count]) => ({
      label: MONTH_NAMES[Number(ym.slice(5, 7)) - 1] || ym,
      count,
    }));

  if (!monthly.length) {
    // Fallback if td ordering changed: aggregate by month name from tooltips
    const now = new Date();
    const rolling = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      rolling.push({ label: MONTH_NAMES[d.getUTCMonth()], count: 0 });
    }
    for (const m of contribHtml.matchAll(/<tool-tip[^>]*>(\d+)\s+contributions?\s+on\s+([A-Za-z]+)\s+\d+/gi)) {
      const idx = MONTH_INDEX[m[2].toLowerCase()];
      const slot = rolling.find((r) => MONTH_INDEX[r.label.toLowerCase()] === idx);
      if (slot) slot.count += Number(m[1]);
    }
    monthly = rolling;
  }

  // 2. Public profile followers & repo count
  const profRes = await fetchWithTimeout(`https://github.com/${USERNAME}`, { headers });
  if (!profRes.ok) {
    throw new Error(`Public profile fetch failed: HTTP ${profRes.status}`);
  }
  const profHtml = await profRes.text();
  const follMatch = profHtml.match(/tab=followers[\s\S]{0,700}?<span[^>]*>([\d,]+)<\/span>\s*followers?/i);
  const followers = follMatch ? Number(follMatch[1].replaceAll(",", "")) : 0;

  // 3. Public repositories pages (count, stars, forks, primary languages)
  let publicRepos = 0;
  let totalStars = 0;
  let totalForks = 0;
  const langCounts = new Map();

  for (let page = 1; page <= 5; page++) {
    const pageRes = await fetchWithTimeout(`https://github.com/${USERNAME}?page=${page}&tab=repositories`, { headers });
    if (!pageRes.ok) break;
    const html = await pageRes.text();
    const items = [...html.matchAll(/<li[^>]*itemprop="owns"[^>]*>([\s\S]*?)<\/li>/g)];
    if (!items.length) break;

    for (const item of items) {
      const block = item[1];
      if (/Forked from/i.test(block)) continue;
      publicRepos += 1;
      const starM = block.match(/\/stargazers"[^>]*>[\s\S]*?<\/svg>\s*([\d,]+)/);
      if (starM) totalStars += Number(starM[1].replaceAll(",", ""));
      const forkM = block.match(/\/forks"[^>]*>[\s\S]*?<\/svg>\s*([\d,]+)/);
      if (forkM) totalForks += Number(forkM[1].replaceAll(",", ""));
      const langM = block.match(/itemprop="programmingLanguage"[^>]*>([^<]+)<\/span>/);
      if (langM) {
        const lang = langM[1].trim();
        langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
      }
    }
    if (!/Next<\/a>/i.test(html)) break;
  }

  const languages = [...langCounts.entries()]
    .map(([name, value]) => ({
      name,
      value,
      color: LANG_COLORS[name] || "#0EA5E9",
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  return {
    username: USERNAME,
    totalContributions,
    publicRepos,
    followers,
    totalStars,
    totalForks,
    langUnit: "By Repo",
    sourceLabel: `Synced ${new Date().toISOString().slice(0, 10)} · Public`,
    monthly: monthly.length ? monthly : [{ label: "Now", count: 0 }],
    languages: languages.length ? languages : [{ name: "None", value: 1, color: "#64748B" }],
  };
}

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildMetricsSvg(metrics, theme) {
  const isDark = theme === "dark";
  const palette = isDark
    ? {
        bg: "#0F172A",
        panel: "#1E293B",
        border: "#1E293B",
        innerBorder: "#334155",
        text: "#F8FAFC",
        muted: "#94A3B8",
        subtle: "#64748B",
        cyan: "#0EA5E9",
        emerald: "#10B981",
        grid: "#334155",
      }
    : {
        bg: "#F8FAFC",
        panel: "#FFFFFF",
        border: "#CBD5E1",
        innerBorder: "#E2E8F0",
        text: "#0F172A",
        muted: "#475569",
        subtle: "#64748B",
        cyan: "#0284C7",
        emerald: "#059669",
        grid: "#E2E8F0",
      };

  const chartX = 278;
  const chartY = 72;
  const chartW = 304;
  const chartH = 114;
  const monthly = metrics.monthly.length ? metrics.monthly : [{ label: "Now", count: 0 }];
  const maxVal = Math.max(10, ...monthly.map((m) => m.count));
  const stepX = monthly.length > 1 ? chartW / (monthly.length - 1) : 0;

  const pts = monthly.map((m, i) => {
    const x = chartX + i * stepX;
    const y = chartY + chartH - (m.count / maxVal) * chartH;
    return { x, y, ...m };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(chartY + chartH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(chartY + chartH).toFixed(1)} Z`
      : "";

  const peak = pts.reduce((best, cur) => (cur.count > best.count ? cur : best), pts[0]);

  const langs = (metrics.languages || []).slice(0, 6);
  const totalLang = Math.max(1, langs.reduce((s, l) => s + l.value, 0));
  const barX = 632;
  const barY = 74;
  const barW = 248;
  const barH = 10;

  let cursorX = barX;
  const barSegments = langs
    .map((lang, idx) => {
      const segW =
        idx === langs.length - 1
          ? Math.max(0, barX + barW - cursorX)
          : Math.max(4, (lang.value / totalLang) * barW);
      const rect = `<rect x="${cursorX.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="${barH}" fill="${lang.color}"/>`;
      cursorX += segW;
      return rect;
    })
    .join("");

  const legendItems = langs
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = 632 + col * 128;
      const ly = 112 + row * 28;
      const pct = ((lang.value / totalLang) * 100).toFixed(0);
      return `
      <circle cx="${lx + 5}" cy="${ly - 4}" r="4.5" fill="${lang.color}"/>
      <text x="${lx + 15}" y="${ly}" fill="${palette.text}" font-size="12" font-weight="500">${escapeXml(lang.name)}</text>
      <text x="${lx + 120}" y="${ly}" text-anchor="end" fill="${palette.muted}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="11.5">${pct}%</text>
    `;
    })
    .join("");

  const monthLabels = pts
    .filter((_, i) => i % 2 === 0 || i === pts.length - 1)
    .map(
      (p) =>
        `<text x="${p.x.toFixed(1)}" y="${chartY + chartH + 22}" text-anchor="middle" fill="${palette.muted}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="11">${escapeXml(p.label)}</text>`
    )
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 246" width="920" height="246" role="img" aria-label="GitHub Analytics and Language Distribution for ${escapeXml(metrics.username)}">
  <defs>
    <linearGradient id="areaGrad-${theme}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${palette.cyan}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${palette.emerald}" stop-opacity="0.02"/>
    </linearGradient>
    <linearGradient id="strokeGrad-${theme}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${palette.cyan}"/>
      <stop offset="100%" stop-color="${palette.emerald}"/>
    </linearGradient>
    <clipPath id="langBarClip-${theme}">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5"/>
    </clipPath>
  </defs>

  <g font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">
    <rect x="1" y="1" width="918" height="244" rx="14" fill="${palette.bg}" stroke="${palette.border}" stroke-width="1.5"/>

    <!-- Left Panel: GitHub Snapshot -->
    <rect x="18" y="18" width="224" height="210" rx="12" fill="${palette.panel}" stroke="${palette.innerBorder}" stroke-width="1"/>
    <text x="36" y="46" fill="${palette.text}" font-size="14.5" font-weight="600">GitHub Overview</text>
    <line x1="36" y1="60" x2="224" y2="60" stroke="${palette.innerBorder}" stroke-width="1"/>

    <g font-size="12.5">
      <text x="36" y="92" fill="${palette.muted}">Contributions (12m)</text>
      <text x="224" y="92" text-anchor="end" fill="${palette.cyan}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="15" font-weight="700">${metrics.totalContributions}</text>

      <text x="36" y="126" fill="${palette.muted}">Public (Non-Fork)</text>
      <text x="224" y="126" text-anchor="end" fill="${palette.text}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="15" font-weight="700">${metrics.publicRepos}</text>

      <text x="36" y="160" fill="${palette.muted}">Followers</text>
      <text x="224" y="160" text-anchor="end" fill="${palette.text}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="15" font-weight="700">${metrics.followers}</text>

      <text x="36" y="194" fill="${palette.muted}">Stars / Forks</text>
      <text x="224" y="194" text-anchor="end" fill="${palette.emerald}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="14" font-weight="700">${metrics.totalStars} / ${metrics.totalForks}</text>
    </g>

    <!-- Center Panel: 12-Month Contribution Activity -->
    <rect x="256" y="18" width="348" height="210" rx="12" fill="${palette.panel}" stroke="${palette.innerBorder}" stroke-width="1"/>
    <text x="276" y="46" fill="${palette.text}" font-size="14.5" font-weight="600">Activity (12m)</text>
    <text x="584" y="46" text-anchor="end" fill="${palette.emerald}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="11.5">Peak: ${peak.count} (${escapeXml(peak.label)})</text>

    <line x1="${chartX}" y1="${chartY}" x2="${chartX + chartW}" y2="${chartY}" stroke="${palette.grid}" stroke-dasharray="3 4" stroke-width="1"/>
    <line x1="${chartX}" y1="${chartY + chartH / 2}" x2="${chartX + chartW}" y2="${chartY + chartH / 2}" stroke="${palette.grid}" stroke-dasharray="3 4" stroke-width="1"/>
    <line x1="${chartX}" y1="${chartY + chartH}" x2="${chartX + chartW}" y2="${chartY + chartH}" stroke="${palette.grid}" stroke-width="1"/>

    ${areaPath ? `<path d="${areaPath}" fill="url(#areaGrad-${theme})"/>` : ""}
    ${linePath ? `<path d="${linePath}" fill="none" stroke="url(#strokeGrad-${theme})" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
    <circle cx="${peak.x.toFixed(1)}" cy="${peak.y.toFixed(1)}" r="4.5" fill="${palette.emerald}" stroke="${palette.panel}" stroke-width="2"/>
    ${monthLabels}

    <!-- Right Panel: Top Languages -->
    <rect x="618" y="18" width="284" height="210" rx="12" fill="${palette.panel}" stroke="${palette.innerBorder}" stroke-width="1"/>
    <text x="632" y="46" fill="${palette.text}" font-size="14.5" font-weight="600">Languages</text>
    <text x="880" y="46" text-anchor="end" fill="${palette.muted}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="11">${escapeXml(metrics.langUnit)}</text>

    <g clip-path="url(#langBarClip-${theme})">
      ${barSegments}
    </g>
    ${legendItems}

    <text x="880" y="212" text-anchor="end" fill="${palette.subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="10.5">${escapeXml(metrics.sourceLabel)}</text>
  </g>
</svg>
`;
}

async function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  let metrics;

  if (FORCE_SEED) {
    metrics = getVerifiedSeedMetrics();
  } else {
    try {
      metrics = await fetchLiveGraphQLMetrics();
    } catch (graphqlErr) {
      console.warn(`Primary GraphQL unavailable (${graphqlErr.message}); switching to public GitHub fallback...`);
      metrics = await fetchPublicHtmlMetrics();
    }
  }

  fs.writeFileSync(path.join(ASSETS_DIR, "stats-dark.svg"), buildMetricsSvg(metrics, "dark"), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, "stats-light.svg"), buildMetricsSvg(metrics, "light"), "utf8");
  console.log(
    `Generated stats SVGs [${metrics.sourceLabel}] — contributions=${metrics.totalContributions}, repos=${metrics.publicRepos}, followers=${metrics.followers}, stars=${metrics.totalStars}, forks=${metrics.totalForks}`
  );
}

main().catch((err) => {
  console.error(`Metrics update failed cleanly (existing assets preserved): ${err.message}`);
  process.exit(1);
});
