import { ExamSetupWizard } from "../features/planner/ExamSetupWizard.jsx";

export function ExamSetupPage() {
  return (
    <div className="notebook-sheet mx-auto max-w-[760px]">
      <h1 className="nb-h1">
        <span className="nb-highlight">Create exam study setup</span>
      </h1>
      <p className="mt-2 mb-6 text-[15px] text-[var(--muted)]">
        Enter your exam date, goal, daily study availability, and weak subjects.
      </p>
      <ExamSetupWizard />
    </div>
  );
}
