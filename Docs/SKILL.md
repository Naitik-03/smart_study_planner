---
name: smart-learning-planner
description: Use when building or changing the Smart Learning Planner, a React, Tailwind, Axios, Express and MySQL study planner with Gemini, scheduling algorithms and habit features.
---

# Smart Learning Planner

A student registers, enters an exam date, goal, weak subjects and daily study minutes, and gets a daily schedule, topic priorities, a revision timetable, a weekly report and a readiness estimate. Missed work is rescheduled automatically. This is a resume project, so favor clear, tested, explainable code over extra features.

## Stack

- Client: React (Vite), Tailwind CSS, Axios, React Router, Recharts
- Server: Node.js, Express, `mysql2/promise` with plain parameterized SQL
- Database: MySQL 8 only. Never add MongoDB or Mongoose.
- Auth: bcrypt, JWT in an httpOnly cookie
- Other: Zod, `@google/genai`, YouTube Data API v3, Socket.IO, node-cron, Vitest, Supertest
- Use JavaScript with ES modules. Check current official docs before installing or configuring a library.

## Comment rules

- Comment only where another developer needs it: a non-obvious reason, a formula, an edge case, or an external limit.
- Keep each comment to one short line where possible.
- Do not add comments that repeat the code.
- No banner or divider comments, decorative lines, emoji, file header blocks or commented-out code.

Good: `// Count a task as missed only once so reruns stay safe.`

## Structure

```text
client/src/
  api/           axiosClient.js and one file per resource
  components/    common/, layout/, charts/
  features/      auth/, planner/, topics/, pomodoro/, rewards/, rooms/, reports/
  context/       AuthContext.jsx
  hooks/  pages/  utils/
  App.jsx  main.jsx  index.css
server/
  database/      schema.sql, seed.sql
  tests/
  src/
    config/      env.js, db.js, gemini.js
    models/      userModel.js, examModel.js, subjectModel.js, topicModel.js, taskModel.js,
                 pomodoroModel.js, rewardModel.js, roomModel.js, videoModel.js
    controllers/ authController.js, examController.js, topicController.js, taskController.js,
                 reportController.js, pomodoroController.js, rewardController.js, roomController.js
    routes/      index.js, authRoutes.js, examRoutes.js, topicRoutes.js, taskRoutes.js,
                 reportRoutes.js, pomodoroRoutes.js, rewardRoutes.js, roomRoutes.js
    validators/
    services/
      scheduling/  priority.js, scheduler.js, revision.js, reschedule.js
      ai/          geminiService.js, prompts.js, schemas.js
      readinessService.js  reportService.js  streakService.js  youtubeService.js
    middlewares/ auth.js, validate.js, rateLimit.js, errorHandler.js
    sockets/     roomSocket.js
    jobs/        nightlyReschedule.js, weeklyReport.js
    utils/  app.js  server.js
```

## Code conventions

- Backend flow: route, controller, service, model. Simple reads may go from controller to model.
- Models are plain modules of parameterized `mysql2` queries, one per resource. No ORM and no SQL outside `models/`.
- Routes only map paths and middleware. Controllers only handle the request and response.
- Scheduling functions are pure: pass in data and today's date, return a plan.
- React components never import Axios directly. Use `src/api/` with one shared instance (`withCredentials: true`) and a 401 interceptor.
- Style with Tailwind utilities. Move repeated UI into `components/common/`.
- Every data screen has loading, empty and error states, and works on mobile.
- Components use PascalCase, hooks start with `use`, other files use camelCase.
- Database names use snake_case.
- Errors go to one handler and return `{ "error": { "code", "message" } }`.

## Environment configuration

Never hardcode a base URL or origin.

`client/.env`

```text
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

`client/src/api/axiosClient.js`

```js
import axios from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

export default axiosClient;
```

`server/.env`

```text
ALLOWED_ORIGINS=http://localhost:5173
```

Separate multiple origins with commas. Parse them once in `config/env.js`:

```js
export const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
```

Use the same list for Express and Socket.IO:

```js
app.use(cors({ origin: allowedOrigins, credentials: true }));
const io = new Server(httpServer, { cors: { origin: allowedOrigins, credentials: true } });
```

Stop at startup with a clear error if a required variable is missing.

## Database

| Table | Key columns |
| --- | --- |
| users | name, email unique, password_hash, timezone, xp |
| exams | user_id, title, exam_date, goal, daily_minutes |
| subjects | exam_id, name, is_weak |
| topics | subject_id, name, weight, est_minutes, done_minutes, confidence, revision_stage, missed_count, last_studied_on, status |
| schedule_tasks | exam_id, topic_id, task_date, task_type, minutes, status |
| confidence_logs | topic_id, rating, created_at |
| pomodoro_sessions | user_id, task_id, started_at, ended_at, minutes |
| streaks | user_id, current_count, best_count, last_active_on, freezes_left |
| user_badges | user_id, badge_code, earned_at; unique (user_id, badge_code) |
| study_rooms | owner_id, name, join_code unique, timer_started_at |
| room_members | room_id, user_id; unique pair |
| video_cache | query_key unique, results_json, fetched_at |

Use foreign keys, and index `schedule_tasks (exam_id, task_date)`. `task_type` is study, revision or mock. `status` on tasks is pending, done or missed.

## API

```text
POST  /api/auth/register | login | logout      GET /api/auth/me
POST  /api/exams
POST  /api/exams/:id/topics/suggest            POST /api/exams/:id/topics
POST  /api/exams/:id/plan                      GET  /api/exams/:id/schedule?from=&to=
PATCH /api/tasks/:id                           PATCH /api/topics/:id/confidence
GET   /api/exams/:id/readiness                 GET  /api/reports/weekly
POST  /api/pomodoro                            GET  /api/rewards
GET   /api/topics/:id/videos                   POST /api/rooms, /api/rooms/join
```

## Algorithms

Priority, with every input scaled 0 to 1 and weights held in one config object:

```text
0.30 * (5 - confidence) / 4
+ 0.20 * weakSubject
+ 0.20 * (weight - 1) / 4
+ 0.20 * forgettingRisk      1 - exp(-daysSinceStudy / interval), or 0.5 if never studied
+ 0.10 * min(missedCount, 3) / 3
```

Daily schedule:
1. Slots are 30 minutes: 25 study, 5 break.
2. The last 15% of days (at least 2) hold only revision and mocks.
3. Due revisions go first, up to 30% of slots (at least 1).
4. Fill the rest by priority, at most 2 slots per topic per day.
5. With two or more subjects, one subject takes at most 60% of a day.
6. If time is short, return the uncovered topics and a warning.

Revision intervals are 1, 3, 7, 14, 30 days. Rating 4-5 advances, 3 repeats, 1-2 resets. Nothing is scheduled after the exam.

Reschedule in one transaction: mark past pending tasks missed, increment missed_count, delete future pending tasks, rebuild from today. Keep completed history. It must be safe to run twice. Use the student's timezone for dates.

Readiness (an estimate, shown with its parts):
`100 * (0.35 coverage + 0.25 confidence + 0.20 completion over 14 days + 0.20 on-time revision)`

## Gemini

- Server only. Uses: topic breakdown, priority explanation, weekly summary.
- The scheduling engine decides dates and priority. Gemini never does.
- Request schema-based JSON, then validate with Zod:

```js
const interaction = await ai.interactions.create({
  model: env.GEMINI_MODEL,
  input: prompt,
  response_format: { type: "text", mime_type: "application/json", schema },
});
const data = zodSchema.parse(JSON.parse(interaction.output_text));
```

- Set `GEMINI_MODEL=gemini-3.8-flash` unless the official docs show it is retired.
- Add a timeout and a non-AI fallback. Do not send names or emails.
- Students review suggested topics before they are saved.

## Habit features

- Pomodoro 25/5, 15-minute break after 4 rounds, computed from the start timestamp.
- A streak day needs one done task or focus session. One freeze per week.
- XP: 10 per session, 20 per task. Badges at 3, 7, 30 day streaks. Awarded server-side once.
- Ask for confidence after a topic is finished.
- Group rooms: join code, presence, shared server-timed Pomodoro, authenticated sockets.

## YouTube

Search is limited to 100 calls a day per project by default. Cache by normalized topic for 7 days, search only on demand, use `safeSearch=strict` and `videoEmbeddable=true`.

## Security

Validate all input with Zod, check record ownership on every route and socket event, rate limit auth and AI routes, restrict CORS to `ALLOWED_ORIGINS`, protect cookie-based writes against CSRF (SameSite plus a check against the same list), and keep secrets in `.env`. Commit only `.env.example`.

Server variables: `PORT, ALLOWED_ORIGINS, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET, GEMINI_API_KEY, GEMINI_MODEL, YOUTUBE_API_KEY`

Client variables: `VITE_API_URL, VITE_SOCKET_URL`

## Build order

1. Setup, schema, auth
2. Study setup and topics
3. Priority, scheduler, revision, with tests
4. Completion, confidence, rescheduling
5. Gemini, readiness, weekly report
6. Pomodoro, streaks, YouTube
7. Group study
8. Seed data, README, deployment

Work one phase at a time. After each, run the app and tests, report what passed and what did not, then wait before starting the next.

## Done means

- Tests cover: exam tomorrow, no weak subjects, one subject, too many topics, several missed days, reschedule run twice.
- The app works when Gemini or YouTube is unavailable.
- README has setup steps, architecture, formulas, screenshots, demo login and trade-offs.
