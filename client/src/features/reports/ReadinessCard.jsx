const COMPONENT_META = [
  { key: "coverage", label: "Syllabus coverage", weight: "35%" },
  { key: "confidence", label: "Average confidence", weight: "25%" },
  { key: "completionLast14Days", label: "14-day completion", weight: "20%" },
  { key: "revisionsOnTime", label: "On-time revisions", weight: "20%" },
];

export function ReadinessCard({ readiness }) {
  if (!readiness) return null;

  return (
    <div className="plain-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="nb-h2">Exam readiness estimate</h2>
          <p className="text-[13px] text-[var(--muted)]">{readiness.note}</p>
        </div>
        <div className="rounded-[10px] border-2 border-[var(--ink)] bg-[var(--tan)] px-4 py-1.5 text-right">
          <span className="font-script text-[56px] leading-none font-bold text-[var(--cocoa)]">
            {readiness.score}%
          </span>
          <p className="text-[11px] font-bold tracking-wide text-[var(--ink)] uppercase">
            Estimate
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {COMPONENT_META.map((item) => {
          const val = readiness.components?.[item.key] ?? 0;
          return (
            <div
              key={item.key}
              className="rounded-[10px] border border-[var(--line)] bg-[#FFFDF6] p-3"
            >
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[var(--ink)]">
                  {item.label} ({item.weight})
                </span>
                <span className="font-bold text-[var(--cocoa)]">{val}%</span>
              </div>
              <div className="nb-progress-track mt-2">
                <div className="nb-progress-fill" style={{ width: `${val}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
