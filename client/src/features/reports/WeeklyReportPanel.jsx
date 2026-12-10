import { WeeklyStudyChart } from "../../components/charts/WeeklyStudyChart.jsx";

const EMPTY_REPORT = {
  weekStart: "",
  weekEnd: "",
  plannedMinutes: 0,
  completedMinutes: 0,
  completionRate: 0,
  tasksDone: 0,
  tasksMissed: 0,
  averageConfidence: 0,
  days: [],
  aiInsight: {
    source: "fallback",
    summary:
      "No study sessions scheduled yet. Create an exam plan to start tracking weekly progress.",
    focusTip: "Create an exam plan and complete your first 25-minute Pomodoro block.",
  },
};

export function WeeklyReportPanel({ report, loading = false }) {
  const view = report || EMPTY_REPORT;

  return (
    <section className="notebook-sheet space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="nb-h2">Weekly study report</h2>
          <p className="text-[13px] text-[var(--muted)]">
            {view.weekStart && view.weekEnd
              ? `${view.weekStart} to ${view.weekEnd}`
              : "Last 7 days"}
          </p>
        </div>
        <span className="nb-pill">
          {loading ? "Refreshing..." : `${view.completionRate}% planned completed`}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[10px] border-2 border-[var(--ink)] bg-[#FFFDF6] p-3">
          <p className="text-[12px] font-semibold text-[var(--muted)]">Completed</p>
          <p className="mt-1 text-[18px] font-bold text-[var(--ink)]">
            {view.completedMinutes}m
          </p>
        </div>
        <div className="rounded-[10px] border-2 border-[var(--ink)] bg-[#FFFDF6] p-3">
          <p className="text-[12px] font-semibold text-[var(--muted)]">Planned</p>
          <p className="mt-1 text-[18px] font-bold text-[var(--ink)]">
            {view.plannedMinutes}m
          </p>
        </div>
        <div className="rounded-[10px] border-2 border-[var(--ink)] bg-[#FFFDF6] p-3">
          <p className="text-[12px] font-semibold text-[var(--muted)]">Done / Missed</p>
          <p className="mt-1 text-[18px] font-bold text-[var(--ink)]">
            {view.tasksDone} / {view.tasksMissed}
          </p>
        </div>
        <div className="rounded-[10px] border-2 border-[var(--ink)] bg-[#FFFDF6] p-3">
          <p className="text-[12px] font-semibold text-[var(--muted)]">Avg. confidence</p>
          <p className="mt-1 text-[18px] font-bold text-[var(--ink)]">
            {view.averageConfidence}/5
          </p>
        </div>
      </div>

      <WeeklyStudyChart days={view.days} />

      {view.aiInsight && (
        <div className="chalkboard space-y-1.5 text-[14px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="nb-h3 chalkboard-title">Weekly coach summary</h3>
            <span className="chalkboard-sub text-[12px]">
              Source: {view.aiInsight.source}
            </span>
          </div>
          <p className="text-[var(--chalk)]">{view.aiInsight.summary}</p>
          <p className="text-[13px] font-semibold text-[var(--hl)]">
            Tip: {view.aiInsight.focusTip}
          </p>
        </div>
      )}
    </section>
  );
}
