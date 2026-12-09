#!/usr/bin/env node
/**
 * Generates self-hosted Developer Atelier GitHub analytics SVGs
 * (assets/stats-dark.svg and assets/stats-light.svg).
 *
 * Uses GitHub GraphQL API when GITHUB_TOKEN is provided (GitHub Actions),
 * or falls back to --seed verified baseline metrics for local generation.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..", "..");
const ASSETS_DIR = path.join(ROOT_DIR, "assets");

const USERNAME = process.env.GITHUB_REPOSITORY_OWNER || "saifulahnmsajed";
const TOKEN = process.env.GITHUB_TOKEN || "";
const USE_SEED = process.argv.includes("--seed") || !TOKEN;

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

function getVerifiedSeedMetrics() {
  return {
    username: USERNAME,
    totalContributions: 255,
    publicRepos: 33,
    followers: 3,
    totalStars: 0,
    totalForks: 1,
    sourceLabel: "Verified Snapshot · Syncs via Actions",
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
      { name: "Java", value: 1, color: LANG_COLORS.Java },
    ],
  };
}

async function fetchLiveGraphQLMetrics() {
  const query = `
    query($login: String!) {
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
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
          totalCount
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

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "saifulahnmsajed-profile-metrics",
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors?.length || !json.data?.user) {
    throw new Error(`GraphQL errors: ${JSON.stringify(json.errors || "missing user")}`);
  }

  const user = json.data.user;
  const calendar = user.contributionsCollection.contributionCalendar;
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthBuckets = new Map();

  for (const week of calendar.weeks || []) {
    for (const day of week.contributionDays || []) {
      const ym = day.date.slice(0, 7);
      monthBuckets.set(ym, (monthBuckets.get(ym) || 0) + day.contributionCount);
    }
  }

  const sortedMonths = [...monthBuckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([ym, count]) => ({
      label: monthNames[Number(ym.slice(5, 7)) - 1] || ym,
      count,
    }));

  let totalStars = 0;
  let totalForks = 0;
  const langMap = new Map();

  for (const repo of user.repositories.nodes || []) {
    totalStars += repo.stargazerCount;
    totalForks += repo.forkCount;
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
    publicRepos: user.repositories.totalCount,
    followers: user.followers.totalCount,
    totalStars,
    totalForks,
    sourceLabel: `Synced ${new Date().toISOString().slice(0, 10)} · GraphQL`,
    monthly: sortedMonths.length ? sortedMonths : [{ label: "Now", count: 0 }],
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
      <text x="36" y="92" fill="${palette.muted}">Contributions</text>
      <text x="224" y="92" text-anchor="end" fill="${palette.cyan}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="15" font-weight="700">${metrics.totalContributions}</text>

      <text x="36" y="126" fill="${palette.muted}">Repositories</text>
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
    <text x="880" y="46" text-anchor="end" fill="${palette.muted}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="11">${USE_SEED ? "By Repo" : "By Bytes"}</text>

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
  const metrics = USE_SEED ? getVerifiedSeedMetrics() : await fetchLiveGraphQLMetrics();

  fs.writeFileSync(path.join(ASSETS_DIR, "stats-dark.svg"), buildMetricsSvg(metrics, "dark"), "utf8");
  fs.writeFileSync(path.join(ASSETS_DIR, "stats-light.svg"), buildMetricsSvg(metrics, "light"), "utf8");
  console.log(`Generated stats-dark.svg and stats-light.svg (${USE_SEED ? "seed" : "live GraphQL"} mode).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
