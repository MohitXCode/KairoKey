<div align="center">
  <img src="./public/kairokey_banner.png" alt="KairoKey Banner" width="100%" />

  <h1>⚡ KairoKey</h1>
  <p><strong>AI-adaptive typing simulator &amp; microsecond keystroke diagnostics built for developers.</strong></p>

  <p>
    <a href="#-features">Features</a> •
    <a href="#-tech-stack">Tech Stack</a> •
    <a href="#-getting-started">Getting Started</a> •
    <a href="#-architecture">Architecture</a> •
    <a href="#-roadmap">Roadmap</a> •
    <a href="./SECURITY.md">Security</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Supabase-Postgres_%26_Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Groq-AI_Coach-F55036?style=for-the-badge&logo=groq&logoColor=white" alt="Groq AI" />
    <img src="https://img.shields.io/badge/Upstash-Redis-00E9A3?style=for-the-badge&logo=upstash&logoColor=black" alt="Upstash Redis" />
  </p>
</div>

---

## 🎯 Why KairoKey?

Most typing apps stop at WPM and raw accuracy. **KairoKey** captures keystroke telemetry at the **microsecond level** to pinpoint the exact finger transitions, key combinations, and syntax patterns slowing you down—then adapts your next drill with AI.

<div align="center">
  <img src="./public/kairokey_preview.svg" alt="KairoKey Performance Terminal Preview" width="800" />
  <br /><br />
  <a href="https://res.cloudinary.com/dhnxkwbqd/video/upload/v1782653939/KairoKey-Intro-Video_huuckn.mp4">
    <img src="https://img.shields.io/badge/▶_Watch_Intro_Video-KairoKey_Demo-7C3AED?style=for-the-badge" alt="Watch KairoKey Intro Video" />
  </a>
</div>

https://res.cloudinary.com/dhnxkwbqd/video/upload/v1782653939/KairoKey-Intro-Video_huuckn.mp4

---

## ✨ Features

| Pillar | What It Does |
| :--- | :--- |
| **🤖 AI-Adaptive Engine** | Generates coherent passages on the fly via **Groq** (with **Mistral** fallback) and adapts character weights to your live latency curve. |
| **💻 Developer Mode** | Practice real source code across **8+ languages** (TypeScript, Python, Rust, Go, C++, and more) with auto-indentation and bracket tracking. |
| **🌐 Topic Mode** | Enter any topic—KairoKey searches the web via **Tavily** and turns live results into custom typing drills. |
| **🖐️ Biometric Heatmaps** | Two-hand SVG finger heatmap and interactive keyboard heatmap highlighting per-finger delay and error bottlenecks. |
| **🧠 AI Coach Summary** | Pinpoints mechanical failure modes (e.g., high latency on specific transitions like `;` → `Enter`). |
| **🏎️ Multiplayer Arena (`/race`)** | Race **2–5 players** in real time over **Supabase Realtime** WebSockets with live cursor sync. |
| **🕹️ Typing Arcade (`/games`)** | Gamified speed drills including **Word Rain**, **Bomb Squad**, and **Zombie March**. |
| **🎓 Academy & Certificates** | **12 structured lessons** from home-row fundamentals to symbol drills, ending with an exam and shareable digital certificate. |
| **🏆 Progression** | Weekly & all-time PostgreSQL leaderboards, **15+ badges**, daily streaks, and personal-best tracking. |

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5
- **Styling & Motion:** Tailwind CSS v4, Radix UI, Framer Motion, Recharts
- **State & Storage:** Zustand, IndexedDB (`idb`)
- **Backend & Realtime:** Supabase (Auth, PostgreSQL, RPC triggers, Realtime WebSockets)
- **AI & Search:** Groq API, Mistral API (fallback), Tavily Search
- **Security & Infra:** Upstash Redis (rate limiting), Cloudflare Turnstile, Resend (OTP & emails)
- **Testing & Quality:** Vitest 4, ESLint 9

---

## 🚀 Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/MohitXCode/KairoKey.git
cd KairoKey
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env.local
```

> See [`.env.example`](./.env.example) for all available keys (Supabase, Groq/Mistral, Tavily, Resend, Upstash Redis, Turnstile, and optional `DISABLE_AUTH` / `MAINTENANCE_MODE` flags) and [`SECURITY.md`](./SECURITY.md) for key-handling guidelines.

### 3. Run Database Migrations

Execute the SQL migrations in [`./supabase/migrations/`](./supabase/migrations/) sequentially in your Supabase SQL Editor (`001_initial_schema.sql` through `011_fix_leaderboard_groupby.sql`).

### 4. Start the Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start typing.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint checks |
| `npm run test` | Run the Vitest test suite |
| `npm run seed:test-users` | Seed test users via `scripts/seed-test-users.mjs` |

---

## 🧱 Architecture

```text
KairoKey/
├── app/                  # Next.js App Router pages & API routes
│   ├── (auth)/           # Authentication layout & flows
│   ├── api/              # AI text generation, heatmaps, leaderboards, stats
│   ├── certificate/      # Digital certificate generation & display
│   ├── dashboard/        # Analytics, heatmaps & achievement widgets
│   ├── games/            # Word Rain, Bomb Squad, Zombie March
│   ├── learn/            # Structured 12-lesson curriculum
│   └── race/             # Supabase Realtime multiplayer race room
├── components/           # Reusable UI, typing engine & SVG visualizations
├── hooks/                # Custom React hooks
├── lib/                  # AI providers, Supabase clients, telemetry & rate limiting
├── public/               # Static assets, PWA manifest & SVG preview
├── scripts/              # Utility scripts (e.g., test user seeding)
└── supabase/migrations/  # PostgreSQL schema & RPC migrations
```

---

## 🔮 Roadmap

<details open>
<summary><strong>Completed Sprints</strong></summary>

- [x] **Sprint 1 — Core Biometrics:** Daily streak tracking, personal best badges, and PB/streak toasts.
- [x] **Sprint 2 — Social & Quotes:** Quote mode, achievements panel, SQL leaderboards, and dynamic footer.
- [x] **Sprint 3 — Analytics Heatmaps:** Visual keyboard & finger heatmaps, AI mistake drills, and custom passages.
- [x] **Sprint 4 — Academy:** 12 structured typing lessons and certificate generation engine.
- [x] **Sprint 5 — Arcade & Arena:** WebSocket multiplayer racer and arcade games (*Word Rain*, *Bomb Squad*, *Zombie March*).

</details>

<details open>
<summary><strong>Up Next</strong></summary>

- [ ] **Multi-Theme Presets:** Nord, Solarized, Dracula, and Monokai syntax highlighting presets.
- [ ] **Mistake History Logging:** Persistent mistake-drill history on the dashboard to track improvement over time.
- [ ] **Dynamic Sound Engine:** Configurable typewriter, silent, and mechanical clicky sound profiles.

</details>

---

## 🤝 Contributing

Contributions, bug reports, and feature ideas are welcome! Feel free to open an issue or submit a pull request.

<div align="center">
  <br />
  <p>Built with ❤️ by <a href="https://github.com/MohitXCode">MohitXCode</a> • <a href="https://mohitxcode.space/">mohitxcode.space</a></p>
</div>
