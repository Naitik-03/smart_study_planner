# Smart Learning Planner

An adaptive full-stack study planner built with **React, Tailwind CSS, Axios, Node.js, Express, and MySQL 8** (a MERN-style stack with **MySQL replacing MongoDB**). Students enter an exam date, study goal, weak subjects, and daily available minutes to receive a deterministic daily schedule, prioritized topic queue, spaced-repetition revision timetable, weekly study report, and explainable exam readiness estimate.

**Live Demo:** [https://smart-study-planner-phi-dusky.vercel.app/](https://smart-study-planner-phi-dusky.vercel.app/)

## Key Capabilities

- **Deterministic Scheduling Engine:** Multi-factor topic priority scoring, 30-minute (25m focus / 5m break) slot allocation, subject-balance caps, spaced repetition intervals (`[1, 3, 7, 14, 30]` days), and idempotent MySQL-transactional auto-rescheduling for missed work.
- **Responsible Gemini AI Integration:** Server-side `@google/genai` integration with JSON schema + Zod validation, timeouts, and deterministic fallbacks for syllabus topic suggestions and weekly study coaching summaries—while keeping dates and priority math deterministic.
- **Habit Science & Engagement:** Server-computed Pomodoro timer (25/5/15), timezone-aware daily streaks with 1 weekly freeze, server-awarded XP (`+10` Pomodoro / `+20` task) and milestone badges (`3`, `7`, `30` days), post-completion confidence tracking, and 7-day cached YouTube study video recommendations.
- **Group Study Mode:** Invite-code study rooms with authenticated Socket.IO connections, live member presence, and a shared server-timed Pomodoro countdown.

---

## System Architecture

```mermaid
flowchart LR
    Client[React + Tailwind + Axios] -->|REST + httpOnly JWT| API[Express API]
    Client <-->|Socket.IO| Rooms[Study Room Sockets]
    API --> Services[Scheduling, AI & Habit Services]
    Rooms --> Services
    Jobs[node-cron Jobs] --> Services
    Services --> Models[Parameterized MySQL Models]
    Models --> DB[(MySQL 8)]
    Services --> Gemini[Gemini API + Fallback]
    Services --> YouTube[YouTube Data API v3 + 7d Cache]
```

### Relational Data Model (MySQL 8)

```mermaid
erDiagram
    users ||--o{ exams : creates
    exams ||--o{ subjects : has
    subjects ||--o{ topics : contains
    exams ||--o{ schedule_tasks : plans
    topics ||--o{ schedule_tasks : scheduled_as
    topics ||--o{ confidence_logs : rated_in
    users ||--o{ pomodoro_sessions : records
    users ||--|| streaks : keeps
    users ||--o{ user_badges : earns
    users ||--o{ study_rooms : owns
    study_rooms ||--o{ room_members : includes
    users ||--o{ room_members : joins
```

`video_cache` stores normalized topic search results for 7 days to stay within the default YouTube Data API daily quota.

---

## Scheduling & Readiness Formulas

### 1. Topic Priority Score (`server/src/services/scheduling/priority.js`)

All inputs are normalized to `[0, 1]`:

```text
priority = 0.30 * (5 - confidence) / 4
         + 0.20 * weakSubject
         + 0.20 * (weight - 1) / 4
         + 0.20 * forgettingRisk
         + 0.10 * min(missedCount, 3) / 3

forgettingRisk = 1 - exp(-daysSinceStudy / interval), or 0.5 if never studied
```

### 2. Daily Schedule Allocation (`server/src/services/scheduling/scheduler.js`)
- Daily capacity is divided into **30-minute slots** (25m study + 5m break).
- The **last 15% of days** before the exam (minimum 2 days when `totalDays > 2`) hold only `revision` and `mock` tasks.
- On regular days, due spaced revisions are scheduled first (up to **30% of slots**, minimum 1).
- Remaining slots fill by descending priority, capped at **2 slots per topic per day** and **60% per subject** when 2 or more subjects exist.
- If total capacity cannot cover all remaining minutes, uncovered topics and a capacity warning are returned instead of overbooking.

### 3. Spaced Revision & Transactional Rescheduling (`revision.js`, `reschedule.js`)
- Intervals: **`[1, 3, 7, 14, 30]` days**. Rating `4–5` advances stage, `3` repeats, `1–2` resets to stage `0`. Nothing is scheduled after `exam_date`.
- Rescheduling runs inside a single MySQL transaction: marks past `pending` tasks as `missed`, increments `topics.missed_count` once per transitioned task, deletes future `pending` tasks, preserves `done`/`missed` history, and rebuilds from `today` in the student's timezone.

### 4. Exam Readiness Estimate (`server/src/services/readinessService.js`)

```text
readiness = 100 * (0.35 * coverage
                 + 0.25 * confidence
                 + 0.20 * completionLast14Days
                 + 0.20 * revisionsOnTime)
```

Presented explicitly as an estimate alongside its four sub-scores.

---

## Folder Structure

```text
smart-learning-planner/
├── client/
│   └── src/
│       ├── api/            # Shared Axios instance + resource modules
│       ├── components/     # common/, layout/, charts/ (Recharts)
│       ├── features/       # auth/, planner/, topics/, pomodoro/, rewards/, rooms/, reports/
│       ├── context/        # AuthContext.jsx
│       ├── hooks/          # useAuth.js, useSocket.js
│       └── pages/          # Route-level pages
└── server/
    ├── database/           # schema.sql, seed.sql
    ├── tests/              # unit/ and integration/ (Vitest + Supertest)
    └── src/
        ├── config/         # env.js, db.js, gemini.js
        ├── models/         # Parameterized mysql2/promise queries only
        ├── controllers/    # Request/response handling
        ├── routes/         # Express route mapping + middleware
        ├── validators/     # Zod schemas
        ├── services/       # scheduling/ (pure), ai/, readiness, report, streak, youtube
        ├── middlewares/    # auth, validate, rateLimit, errorHandler
        ├── sockets/        # roomSocket.js (authenticated Socket.IO)
        └── jobs/           # nightlyReschedule.js, weeklyReport.js
```

---

## Local Setup

### Prerequisites
- Node.js 20+
- MySQL 8+

### 1. Database Setup

```bash
mysql -u <user> -p -e "CREATE DATABASE IF NOT EXISTS smart_learning_planner;"
mysql -u <user> -p smart_learning_planner < server/database/schema.sql
mysql -u <user> -p smart_learning_planner < server/database/seed.sql
```

### 2. Environment Configuration

Copy the example environment files and fill in your local values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**Server environment variables (`server/.env`):**
- `PORT`, `ALLOWED_ORIGINS` (comma-separated, e.g. `http://localhost:5173`)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`
- `GEMINI_API_KEY`, `GEMINI_MODEL` (optional — deterministic fallback activates when absent)
- `YOUTUBE_API_KEY` (optional — safe search-link fallback activates when absent)

**Client environment variables (`client/.env`):**
- `VITE_API_URL=http://localhost:5000/api`
- `VITE_SOCKET_URL=http://localhost:5000`

### 3. Install & Run

```bash
cd server && npm install && npm run dev
```

In a second terminal:

```bash
cd client && npm install && npm run dev
```

### Demo Login (Synthetic Seed Account)
- **Email:** `demo@smartplanner.dev`
- **Password:** `DemoPass123!`

---

## Tests & Production Build

```bash
cd server && npm test
cd client && npm run build
```

---

## UI Preview Walkthrough

Once running locally, sign in with the demo account to inspect:
1. **Dashboard (`/`):** XP/streak/badge bar, active exam cards, 25/5/15 Pomodoro timer, and Recharts 7-day planned-vs-completed study report with coaching summary.
2. **Exam Workspace (`/exams/:id`):** Readiness breakdown, daily/revision/mock timetable with task completion, confidence rating modal, automatic missed-task rebalancing, topic priority ranking, AI topic breakdown review, and on-demand YouTube video recommendations.
3. **Group Study Mode (`/rooms`):** Create/join study rooms via invite code, live online presence, and a shared server-timed Pomodoro countdown.

*(Add local UI screenshots under `Docs/screenshots/` if hosting on GitHub.)*

---

## Design Decisions & Trade-Offs

| Decision | Reason | Trade-Off |
| --- | --- | --- |
| MySQL 8 with plain parameterized SQL | Relational ownership chains, ACID transactions for rescheduling, transparent SQL | More boilerplate than an ORM |
| Deterministic rule-based scheduler | Predictable, explainable, and unit-testable | Weights are hand-tuned rather than learned |
| Gemini for suggestions/summaries only | Application remains 100% functional if AI fails or keys are absent | Less personalized than an end-to-end learned planner |
| Heuristic readiness estimate | Requires zero historical training dataset | Directional estimate, not a score guarantee |
| 7-day `video_cache` in MySQL | Protects the 100 calls/day YouTube search quota | Cached recommendations can be up to 7 days old |
