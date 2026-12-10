# AGENTS.md

## Project

Smart Learning Planner: students register, enter an exam date, goal, weak subjects and daily study time, and get a study schedule, topic priorities, a revision timetable, weekly reports and a readiness estimate. This is a resume project, so code must be clean, tested and easy to explain.

Full spec (schema, API, algorithms, Gemini, habit features): `.claude/skills/smart-learning-planner/SKILL.md`. Open and read this file before building or changing a feature.

## Stack

- `client/`: React (Vite), Tailwind CSS, Axios
- `server/`: Node.js, Express, MySQL 8 with `mysql2/promise`
- JavaScript with ES modules
- Gemini, YouTube Data API v3, Socket.IO

## Commands

Create these npm scripts in phase 1 and keep this list accurate.

| Task | In `server/` | In `client/` |
| --- | --- | --- |
| Install | `npm install` | `npm install` |
| Run | `npm run dev` | `npm run dev` |
| Test | `npm test` | |
| Build | | `npm run build` |

Database setup: `mysql -u <user> -p <db_name> < server/database/schema.sql`

## Rules

- Use MySQL only. No MongoDB, Mongoose or ORM.
- Backend flow: `routes/` to `controllers/` to `services/` to `models/`. SQL only in `models/`, always parameterized.
- Scheduling functions in `services/scheduling/` stay pure, with unit tests.
- The scheduling engine decides dates and priority. Gemini only suggests topics and explains.
- The app must still work when Gemini or YouTube fails.
- React components call the backend only through `src/api/`.
- Frontend base URL comes from `VITE_API_URL`. Backend origins come from `ALLOWED_ORIGINS`. Never hardcode either.
- Check that every record belongs to the logged-in student.
- Never commit `.env` files or put secrets in the client. Keep `.env.example` current.

## Comments

- Add only comments another developer needs: a non-obvious reason, formula, edge case or limit.
- One short line where possible.
- No comments that repeat the code, banner or divider lines, decorations, emoji, file headers or commented-out code.

## Workflow

- Build one phase at a time, following the build order in the spec.
- Run tests and the build before calling work done. Report anything that fails or was not run.
- Ask before adding a dependency outside the spec or changing the database schema.
