<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg" />
    <img alt="Saiful Ahnm Sajed — Full-Stack and Systems Developer" src="./assets/hero-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <strong>Assalamualaikum, I'm Sajed 👋</strong><br />
  <sub>Computer Science &amp; Engineering (IIUC) · Feni, Bangladesh · Building full-stack applications, mobile interfaces, and Linux systems tools</sub>
</p>

---

## About Me

I am a Computer Science and Engineering student at **International Islamic University Chittagong (IIUC)**, based in **Feni, Bangladesh**, focused on building structured, reliable software across the stack—from responsive web and mobile products to user-space Linux resource controllers.

**Areas of Interest &amp; Project Experience**

- **Full-Stack Software Development &amp; Architecture:** Designing end-to-end TypeScript monorepos with shared validation schemas, authenticated REST APIs, and transactional persistence.
- **Modern Web &amp; Mobile Applications:** Crafting Progressive Web Apps (`React`, `Vite`, `Tailwind CSS`) and cross-platform mobile applications (`Expo`, `React Native`).
- **Linux Systems Programming:** Exploring OS-level scheduling, `cgroups v2` resource isolation, and kernel Pressure Stall Information (`PSI`) telemetry in `Python`.
- **Data Structures, Algorithms &amp; Problem Solving:** Practicing algorithmic reasoning, graph traversal, and competitive programming in `C++` and `Java`.

---

## Tech Stack

| Domain | Verified Technologies &amp; Tools |
| :--- | :--- |
| **Languages** | `TypeScript` · `JavaScript (ES2023)` · `Python 3` · `C++` · `Java` · `HTML5` · `CSS3 / SCSS` |
| **Frontend &amp; Mobile** | `React 18` · `React Router` · `Vite` · `Tailwind CSS` · `Progressive Web Apps` · `Expo` · `React Native` |
| **Backend &amp; Data** | `Node.js` · `Express` · `REST APIs` · `JWT` · `Helmet` · `Zod` · `SQLite (WAL)` · `Supabase` · `PostgreSQL` · `RLS` |
| **Systems &amp; Tooling** | `Linux cgroups v2` · `PSI Telemetry` · `pytest` · `node --test` · `Rich CLI` · `Matplotlib` · `Git` · `GitHub Actions` |

---

## Featured Projects

### 1. Feni Porda Gallery — Full-Stack Commerce Platform &amp; Mobile App *(Flagship)*

> **Full-Stack Monorepo:** [`saifulahnmsajed/feni-porda-gallery-app`](https://github.com/saifulahnmsajed/feni-porda-gallery-app) <br />
> **Earlier Frontend Version:** [`saifulahnmsajed/Feni-Porda-Gallery`](https://github.com/saifulahnmsajed/Feni-Porda-Gallery) · [Live Storefront Demo](https://saifulahnmsajed.github.io/Feni-Porda-Gallery/)

An end-to-end commerce, order-tracking, and shop operations platform built for Feni Porda Gallery, evolving from an earlier static storefront (`Feni-Porda-Gallery`) into a unified **TypeScript monorepo** (`feni-porda-gallery-app`):

- **Shared Domain Layer (`packages/shared`):** Common TypeScript models, `Zod` validation schemas, and typed API client shared across web, mobile, and backend workspaces.
- **Progressive Web App (`apps/web`):** `React 18`, `Vite`, `Tailwind CSS`, and `React Router` storefront &amp; admin console featuring printable invoices and service-worker catalog caching for offline browsing.
- **Mobile Application (`apps/mobile`):** Dedicated `Expo` / `React Native` app covering catalog browsing, cart management, order tracking, and customer accounts.
- **Authenticated API &amp; Dual Database (`apps/api`, `supabase/`):** `Node.js` + `Express` REST API protected with `JWT`, `Helmet`, and `Zod`—supporting zero-external-service local runs via `node:sqlite` (WAL mode + `BEGIN IMMEDIATE` atomic transactions) alongside `Supabase` PostgreSQL migrations, Row-Level Security (`RLS`), and transactional RPCs.

### 2. HostFair — Adaptive Linux CPU Resource Management Daemon *(Systems)*

> **Repository:** [`saifulahnmsajed/hostfair`](https://github.com/saifulahnmsajed/hostfair) · *Operating Systems (CSE-3631, IIUC)*

- **The Problem:** On shared Linux hosts, CPU-intensive "noisy neighbor" workloads cause scheduling delays and tail-latency spikes for co-located latency-sensitive services, while static hard CPU caps waste idle host capacity once contention subsides.
- **The Solution:** A user-space `Python 3` daemon under `cgroups v2` (`hostfair.slice`). It monitors `cpu.stat` and kernel **Pressure Stall Information (`PSI`)** via `cpu.pressure`, dynamically throttles only active noisy processes (`cpu.weight` and `cpu.max`), boosts contended services, and smoothly restores baseline weights after cooldown recovery.
- **Testing &amp; Benchmarking:** Built around pure-Python detection/allocation state machines, a live `Rich` terminal dashboard, `pytest` unit tests, and multi-trial Linux benchmark scripts with `Matplotlib` comparison charts.

### 3. Algorithms, Data Structures &amp; Problem Solving

> **Repositories:** [`Data-Structure`](https://github.com/saifulahnmsajed/Data-Structure) (`C++`) · [`Software-Devlopment-1`](https://github.com/saifulahnmsajed/Software-Devlopment-1) (`Java`) · [`Codeforces_Sheet_4_Strings`](https://github.com/saifulahnmsajed/Codeforces_Sheet_4_Strings)

- **`Data-Structure` (`C++`):** Core implementations of singly/doubly linked lists, stacks, queues, max heaps, and graph traversal / shortest-path algorithms (BFS, DFS, and grid search).
- **`Software-Devlopment-1` &amp; `Codeforces_Sheet_4_Strings` (`Java` / `C++`):** Structured algorithmic solutions for LeetCode and Codeforces problem sets.

### 4. G3 Architects — Responsive Studio Showcase *(Web UI)*

> **Repository:** [`saifulahnmsajed/architect-web-devlop`](https://github.com/saifulahnmsajed/architect-web-devlop) · [Live Demo](https://saifulahnmsajed.github.io/architect-web-devlop/)

A responsive multi-section architecture studio landing page crafted with semantic `HTML5` and modular `CSS3`, focused on visual hierarchy, balanced grid layout, and cross-device responsiveness.

---

## GitHub Analytics

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/stats-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/stats-light.svg" />
    <img alt="GitHub Overview, 12-Month Contribution Activity, and Language Footprint" src="./assets/stats-dark.svg" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://streak-stats.demolab.com?user=saifulahnmsajed&hide_border=false&disable_animations=true&background=0F172A&border=1E293B&stroke=1E293B&ring=0EA5E9&fire=10B981&currStreakNum=F8FAFC&sideNums=F8FAFC&currStreakLabel=0EA5E9&sideLabels=94A3B8&dates=64748B" />
    <source media="(prefers-color-scheme: light)" srcset="https://streak-stats.demolab.com?user=saifulahnmsajed&hide_border=false&disable_animations=true&background=F8FAFC&border=CBD5E1&stroke=E2E8F0&ring=0284C7&fire=059669&currStreakNum=0F172A&sideNums=0F172A&currStreakLabel=0284C7&sideLabels=475569&dates=64748B" />
    <img alt="Saiful Ahnm Sajed Contribution Streak" src="https://streak-stats.demolab.com?user=saifulahnmsajed&hide_border=false&disable_animations=true&background=0F172A&border=1E293B&stroke=1E293B&ring=0EA5E9&fire=10B981&currStreakNum=F8FAFC&sideNums=F8FAFC&currStreakLabel=0EA5E9&sideLabels=94A3B8&dates=64748B" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/saifulahnmsajed/saifulahnmsajed/output/github-snake-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/saifulahnmsajed/saifulahnmsajed/output/github-snake.svg" />
    <img alt="GitHub Contribution Snake Animation" src="https://raw.githubusercontent.com/saifulahnmsajed/saifulahnmsajed/output/github-snake-dark.svg" width="100%" />
  </picture>
</p>

---

## Connect With Me

<p align="center">
  <a href="https://www.linkedin.com/in/saiful-ahnm-sajed-88569520b/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/social-linkedin-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/social-linkedin-light.svg" />
      <img alt="LinkedIn — Saiful Ahnm Sajed" src="./assets/social-linkedin-dark.svg" width="212" />
    </picture>
  </a>
  <a href="https://twitter.com/saifulahnmsajed">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/social-x-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/social-x-light.svg" />
      <img alt="X / Twitter — @saifulahnmsajed" src="./assets/social-x-dark.svg" width="212" />
    </picture>
  </a>
  <a href="https://web.facebook.com/saifulahnmsajed.421/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/social-facebook-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/social-facebook-light.svg" />
      <img alt="Facebook — saifulahnmsajed.421" src="./assets/social-facebook-dark.svg" width="212" />
    </picture>
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/footer-light.svg" />
    <img alt="Saiful Ahnm Sajed — Developer Atelier Footer" src="./assets/footer-dark.svg" width="100%" />
  </picture>
</p>
