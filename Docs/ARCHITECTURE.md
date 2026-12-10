# Architecture

Smart Learning Planner turns an exam date, goal, weak subjects and daily study time into an adaptive study plan.

## System overview

```mermaid
flowchart LR
    Client[React client] -->|Axios REST| API[Express API]
    Client <-->|Socket.IO| Rooms[Study room sockets]
    API --> Services
    Rooms --> Services
    Jobs[Scheduled jobs] --> Services
    Services --> Models
    Models --> DB[(MySQL 8)]
    Services --> Gemini[Gemini API]
    Services --> YouTube[YouTube Data API]
```

## Backend layers

| Layer | Responsibility |
| --- | --- |
| `routes/` | Map paths to middleware and controllers |
| `middlewares/` | Authentication, validation, rate limits, errors |
| `controllers/` | Read the request and send the response |
| `services/` | Business logic and external APIs |
| `services/scheduling/` | Pure functions for priority, schedule, revision and rescheduling |
| `models/` | Parameterized MySQL queries |

## Data model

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

`video_cache` stands alone and stores YouTube results by topic name.

## Plan generation

```mermaid
sequenceDiagram
    participant S as Student
    participant C as Client
    participant A as API
    participant G as Gemini
    participant D as MySQL
    S->>C: Exam date, goal, weak subjects, daily time
    C->>A: Save study setup
    A->>D: Store exam and subjects
    C->>A: Request topic suggestions
    A->>G: Subjects and goal
    G-->>A: Topics as JSON
    A-->>C: Validated suggestions
    S->>C: Review and confirm topics
    C->>A: Save topics and generate plan
    A->>A: Rank topics and fill days
    A->>D: Store schedule tasks
    A-->>C: Daily and revision schedule
```

## Scheduling

### Topic priority

Every input is scaled from 0 to 1.

```text
priority = 0.30 * (5 - confidence) / 4
         + 0.20 * weakSubject
         + 0.20 * (weight - 1) / 4
         + 0.20 * forgettingRisk
         + 0.10 * min(missedCount, 3) / 3

forgettingRisk = 1 - exp(-daysSinceStudy / interval), or 0.5 if never studied
```

### Daily schedule

- Slots are 30 minutes: 25 study and 5 break.
- The last 15% of days (at least 2) are for revision and mock tests.
- Due revisions take up to 30% of slots (at least 1).
- Remaining slots go by priority, at most 2 per topic per day.
- With two or more subjects, one subject takes at most 60% of a day.
- If time is short, the student sees the uncovered topics.

### Revision

Intervals are 1, 3, 7, 14 and 30 days. A confidence of 4 or 5 advances, 3 repeats and 1 or 2 resets. Nothing is scheduled after the exam.

### Rescheduling

In one transaction, past pending tasks are marked missed, future pending tasks are removed and the plan is rebuilt from today. Completed history is kept, and running it twice is safe.

### Readiness

```text
readiness = 100 * (0.35 * coverage
                 + 0.25 * confidence
                 + 0.20 * completionLast14Days
                 + 0.20 * revisionsOnTime)
```

## Security

- Passwords are hashed with bcrypt.
- JWT is stored in an httpOnly cookie.
- Every request and socket event checks record ownership.
- Input is validated with Zod.
- CORS accepts only the origins in `ALLOWED_ORIGINS`.
- API keys stay on the server.

## Design decisions

| Decision | Reason | Trade-off |
| --- | --- | --- |
| MySQL with plain SQL | Related data, transactions, visible queries | More code than an ORM |
| Rule-based scheduler | Predictable, testable, explainable | Weights are hand-tuned |
| Gemini for suggestions only | The app works if AI fails | Less personalised than a learned model |
| Readiness heuristic | No training data is needed | An estimate, not a prediction of marks |
| YouTube caching | Limited search quota | Results can be up to 7 days old |
