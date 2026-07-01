# <p align="center"><img src="./public/kairokey_banner.png" alt="KairoKey Banner" width="100%"></p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Groq-AI_Coach-F34F29?style=for-the-badge&logo=groq&logoColor=white" alt="Groq">
  <img src="https://img.shields.io/badge/Tailwind-CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind">
  <img src="https://img.shields.io/badge/Upstash-Redis-FF3E00?style=for-the-badge&logo=upstash&logoColor=white" alt="Upstash">
</p>

---

## ⚡ The Typing Simulator Built for Developers

**KairoKey** is a state-of-the-art, AI-adaptive typing simulator designed to diagnose and accelerate your typing flow. Unlike generic typing platforms, KairoKey goes beyond basic Word Per Minute (WPM) scores, tracking typing telemetry at the microsecond level to discover exactly where your fingers lose time.

### 🎥 Real-Time Typing Simulator (Live SVG Preview)

<p align="center">
  <svg width="800" height="350" viewBox="0 0 800 350" fill="none" xmlns="http://www.w3.org/2000/svg" style="max-width: 100%; height: auto;">
    <style>
      @keyframes blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0; }
      }
      @keyframes typeText {
        0% { width: 0; }
        10% { width: 0; }
        40% { width: 330px; }
        70% { width: 330px; }
        90% { width: 0; }
        100% { width: 0; }
      }
      @keyframes keyPress1 {
        0%, 100% { fill: #1E1B4B; stroke: #312E81; }
        20% { fill: #c084fc; stroke: #c084fc; filter: drop-shadow(0 0 4px #c084fc); }
        30% { fill: #1E1B4B; stroke: #312E81; }
      }
      @keyframes keyPress2 {
        0%, 100% { fill: #1E1B4B; stroke: #312E81; }
        35% { fill: #22d3ee; stroke: #22d3ee; filter: drop-shadow(0 0 4px #22d3ee); }
        45% { fill: #1E1B4B; stroke: #312E81; }
      }
      @keyframes keyPressSpace {
        0%, 100% { fill: #1E1B4B; stroke: #312E81; }
        25%, 50% { fill: #f472b6; stroke: #f472b6; filter: drop-shadow(0 0 4px #f472b6); }
        30%, 55% { fill: #1E1B4B; stroke: #312E81; }
      }
      .cursor {
        animation: blink 1s infinite;
        fill: #818cf8;
      }
      .typed-text {
        font-family: 'JetBrains Mono', 'Fira Code', monospace;
        font-size: 16px;
        fill: #e2e8f0;
      }
      .code-bg {
        fill: #0c0a0f;
        stroke: #2e263d;
        stroke-width: 1.5px;
        rx: 10px;
      }
      .key {
        rx: 4px;
      }
      .key-active-1 {
        animation: keyPress1 6s indefinite infinite;
      }
      .key-active-2 {
        animation: keyPress2 6s indefinite infinite;
      }
      .key-space {
        animation: keyPressSpace 6s indefinite infinite;
      }
    </style>
    <!-- Background Container -->
    <rect width="800" height="350" rx="16" fill="#09050d" stroke="#1f142e" stroke-width="2"/>
    
    <!-- Window Header -->
    <rect x="20" y="20" width="760" height="40" rx="8" fill="#140d21" />
    <circle cx="45" cy="40" r="6" fill="#ef4444"/>
    <circle cx="65" cy="40" r="6" fill="#f59e0b"/>
    <circle cx="85" cy="40" r="6" fill="#10b981"/>
    <text x="400" y="45" fill="#818cf8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="13" text-anchor="middle" font-weight="600" letter-spacing="1px">KAIROKEY — PERFORMANCE TERMINAL</text>

    <!-- Typing Window -->
    <g transform="translate(40, 80)">
      <rect width="720" height="110" class="code-bg" />
      
      <!-- Code Editor Display -->
      <g transform="translate(25, 25)">
        <text x="0" y="20" fill="#4b5563" font-family="monospace" font-size="14">1</text>
        <text x="0" y="45" fill="#4b5563" font-family="monospace" font-size="14">2</text>
        <text x="0" y="70" fill="#4b5563" font-family="monospace" font-size="14">3</text>
        
        <text x="25" y="20" font-family="monospace" font-size="15" fill="#94a3b8">const <tspan fill="#f43f5e">kairokey</tspan> = <tspan fill="#38bdf8">new</tspan> <tspan fill="#c084fc">TypingEngine</tspan>({</text>
        <text x="25" y="45" font-family="monospace" font-size="15" fill="#94a3b8">  adaptive: <tspan fill="#fbbf24">true</tspan>,</text>
        
        <!-- Mask / animated reveal -->
        <g transform="translate(25, 52)">
          <text x="0" y="18" class="typed-text">  coach: <tspan fill="#34d399">"Groq-AI-Summarizer"</tspan></text>
          <rect x="0" y="0" width="350" height="25" fill="#0c0a0f">
            <animate attributeName="width" values="350; 350; 0; 0; 350; 350" keyTimes="0; 0.1; 0.55; 0.8; 0.95; 1" dur="6s" repeatCount="indefinite" />
          </rect>
          <!-- Blinking Cursor -->
          <rect x="0" y="3" width="8" height="18" class="cursor">
            <animate attributeName="x" values="0; 0; 330; 330; 0; 0" keyTimes="0; 0.1; 0.55; 0.8; 0.95; 1" dur="6s" repeatCount="indefinite" />
          </rect>
        </g>
      </g>
    </g>

    <!-- Interactive Animated Keyboard -->
    <g transform="translate(180, 210)">
      <rect width="440" height="110" rx="10" fill="#140d21" stroke="#25163d" stroke-width="1.5"/>
      
      <!-- Row 1 -->
      <rect x="15" y="15" width="25" height="20" class="key key-active-1" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="45" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="75" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="105" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="135" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="165" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="195" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="225" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="255" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="285" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="315" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="345" y="15" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="375" y="15" width="50" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      
      <!-- Row 2 -->
      <rect x="15" y="40" width="35" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="55" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="85" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="115" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="145" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="175" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="205" y="40" width="25" height="20" class="key key-active-2" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="235" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="265" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="295" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="325" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="355" y="40" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="385" y="40" width="40" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>

      <!-- Row 3 (Home Row) -->
      <rect x="15" y="65" width="40" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="60" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="90" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="120" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="150" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="180" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="210" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="240" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="270" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="300" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="330" y="65" width="25" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="360" y="65" width="65" height="20" class="key" fill="#1E1B4B" stroke="#312E81"/>

      <!-- Row 4 (Spacebar Row) -->
      <rect x="15" y="90" width="70" height="15" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="90" y="90" width="30" height="15" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="125" y="90" width="180" height="15" class="key key-space" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="310" y="90" width="30" height="15" class="key" fill="#1E1B4B" stroke="#312E81"/>
      <rect x="345" y="90" width="80" height="15" class="key" fill="#1E1B4B" stroke="#312E81"/>
    </g>
    
    <!-- AI Sparkles -->
    <g transform="translate(680, 240)">
      <circle cx="20" cy="20" r="15" fill="#f43f5e" opacity="0.15">
        <animate attributeName="r" values="10; 25; 10" dur="3s" repeatCount="indefinite"/>
      </circle>
      <path d="M20 10 L22 17 L29 19 L22 21 L20 28 L18 21 L11 19 L18 17 Z" fill="#ec4899"/>
    </g>
  </svg>
</p>

---

## 🧬 Design DNA & Aesthetics

KairoKey's interface is engineered with a **minimalist, hyper-contrast cybernetic aesthetic**:
*   🎨 **Palette**: Highly calibrated **OKLCH** dynamic color space featuring dark mode base lines (`#09050d` to `#121214`) contrasted with neon purple (`--glow-1`), deep magenta (`--glow-2`), and electric cyan (`--glow-4`) highlights.
*   📐 **Typography**: Blending classic elegance with professional coding environments:
    *   *Display Headers*: **Instrument Serif** (serif, editorial flair)
    *   *System UI*: **Instrument Sans** (geometric, crisp legibility)
    *   *Coding Surface*: **JetBrains Mono** & **Fira Code** (high readability, code ligatures)
*   ✨ **Feedback Loop**: High-frequency cursor overlays, custom SVG heatmaps, and smooth micro-animations mapped directly onto keystrokes.

---

## 💎 Features

### 1. AI-Adaptive Typing Engine
Instead of cycling random word list libraries, KairoKey's engine generates contextually coherent paragraphs on-the-fly:
*   💻 **Developer Mode**: Practice typing actual source code blocks spanning 8+ languages (TypeScript, Python, Rust, Go, C++, etc.) with auto-indentation and curly bracket tracking.
*   📚 **Topic Mode (Web Synced)**: Enter any query; the platform runs a live web search via **Tavily**, synthesizes the results with Groq AI, and transforms it into a custom character passage.
*   🎯 **Adaptive Feed**: Dynamically weights and feeds you characters based on live latency curves.

### 2. Microsecond Diagnostics & Heatmaps
*   🖐️ **Biometric Finger Heatmap**: A two-hand SVG coordinate model visualizing error rate alongside delay latency per finger.
*   ⌨️ **Interactive Keyboard Heatmap**: Identifies key combinations that cause muscle memory bottlenecking.
*   🧠 **AI Coach Summary**: Leverages Groq (or Mistral fallback) to diagnose specific mechanical failure modes: *"Your right pinky finger loses an average of 340ms when transitioning between semicolon and enter."*

### 3. Gamification & Progression
*   🏆 **Weekly & All-Time Leaderboards**: Powered by PostgreSQL RPC triggers to rank typing experts worldwide.
*   🎖️ **Badges & Achievements**: 15+ complex unlocking tiers (e.g. *Speed Demon*, *Diamond Fingers*, *Sniper*).
*   🔥 **Streak Tracker**: Tracks consecutive practice days locally and on-chain to encourage daily discipline.
*   🎓 **Curriculum & Certificates**: 12 structured lessons ranging from basic home-row placement to advanced symbol drilling. Pass the final exam to unlock a shareable digital certificate.

### 4. Multiplayer Arena & Arcade Games
*   🏎️ **Real-time Multiplayer Race (`/race`)**: Compete side-by-side with 2–5 players using Supabase Realtime WebSockets to broadcast live cursor movements.
*   🕹️ **Typing Arcade**: High-octane arcade games to gamify your speed drill:
    *   *Word Rain*: Type descending keywords before they impact the lower perimeter.
    *   *Bomb Squad*: defuse time-ticking explosives by typing command codes.
    *   *Zombie March*: Hold back oncoming horde lines by rapid-firing words.

---

## 🛠️ Architecture

```
├── app/                  # Next.js App Router Pages
│   ├── (auth)/           # Authentication layout and routing
│   ├── api/              # API endpoints (AI text, heatmaps, leaderboards, stats)
│   ├── certificate/      # Certification generation and display page
│   ├── dashboard/        # Analytics, heatmaps, and achievement widgets
│   ├── games/            # Word Rain, Bomb Squad, Zombie March
│   ├── learn/            # Structured lessons index
│   └── race/             # Supabase Realtime multi-user race room
├── components/           # Reusable UI Blocks
│   ├── typing/           # Typing interface engine & keystroke diagnostics
│   ├── visualizations/   # SVG keyboard & finger heatmap views
│   └── ui/               # Custom buttons, cards, tooltips, border glows
├── lib/                  # Backend utilities & logic
│   ├── ai/               # Groq & Mistral integration
│   ├── supabase/         # Client initialization and DB typings
│   ├── typing/           # Telemetry metrics and keycode translation
│   └── rate-limit.ts     # Upstash Redis rate-limiter configuration
└── supabase/             # DB schema & migrations
```

---

## 🚀 Setup & Execution

### 1. Install Dependencies
Clone the repository and run:
```bash
npm install
```

### 2. Environment Configuration
Create a `.env.local` file in your root folder:
```env
# Supabase Connectivity
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# AI Orchestration
GROQ_API_KEY=your_groq_api_key
MISTRAL_API_KEY=your_mistral_api_key

# Integrations & Search
TAVILY_API_KEY=your_tavily_api_key
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=dhnxkwbqd

# Cache & Rate Limiting
UPSTASH_REDIS_REST_URL=your_upstash_redis_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_token

# Turnstile Security Guard
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_turnstile_site_key
TURNSTILE_SECRET_KEY=your_turnstile_secret_key
```

### 3. Database Schema Setup
Execute the migration scripts located in `./supabase/migrations/` sequentially inside your Supabase SQL editor:
1.  `001_initial_schema.sql` (Creates base profiles & statistics schema)
2.  `002_streak_personal_bests.sql` (Appends streak tables & PBs)
3.  `003_sprint2_quote_leaderboard.sql` (Leaderboard procedures and indices)
4.  `004_lessons_certificate.sql` (Adds curriculum milestones)
5.  `005_race_rooms.sql` (Sets up multiplayer rooms)

### 4. Running Locally
Run the Vite/Next dev server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to start typing.

---

## 🔮 Roadmap Progress

### Completed Sprints
- [x] **Sprint 1: Core Biometrics**: Daily Streak tracking + Personal Best badges + PB/Streak toasting.
- [x] **Sprint 2: Social & Quotes**: Quote Mode + Achievements Panel + SQL Leaderboards + Dynamic Footer.
- [x] **Sprint 3: Analytics Heatmaps**: Visual Keyboard Heatmaps + AI Mistake drills + Custom user passages.
- [x] **Sprint 4: Academy**: 12 structured typing lessons + Certificate generation engine.
- [x] **Sprint 5: Arcade & Arena**: WebSockets Multiplayer Racer + Arcade Games (Word Rain, Bomb Squad).

### Ongoing Backlog
- [ ] **Multi-Theme Presets**: Nord, Solarized, Dracula, and Monokai syntax highlighting presets.
- [ ] **Mistake History Logging**: Tracking mistake drills on the dashboard to visualize improvement over time.
- [ ] **Dynamic Sound Engine**: Custom typewriter, silent, and clicky sound configurations.

---

<p align="center">
  Built with ❤️ by <a href="https://github.com/MohitXCode">mohitxcode</a>
</p>
