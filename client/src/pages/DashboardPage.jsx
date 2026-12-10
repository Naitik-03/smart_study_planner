import { useCallback, useEffect, useState } from "react";
import { LuPlus, LuTrophy } from "react-icons/lu";
import { Link } from "react-router-dom";
import { listExams } from "../api/examApi.js";
import { getWeeklyReport } from "../api/reportApi.js";
import { getRewards } from "../api/rewardApi.js";
import { Alert } from "../components/common/Alert.jsx";
import { Button } from "../components/common/Button.jsx";
import { Spinner } from "../components/common/Spinner.jsx";
import { PomodoroTimer } from "../features/pomodoro/PomodoroTimer.jsx";
import { WeeklyReportPanel } from "../features/reports/WeeklyReportPanel.jsx";
import { RewardsBar } from "../features/rewards/RewardsBar.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { formatDaysRemaining } from "../utils/dateUtils.js";
import { getApiErrorMessage } from "../utils/errorMessage.js";

const DEFAULT_REWARDS = {
  xp: 0,
  streak: {
    current_count: 0,
    best_count: 0,
    last_active_on: null,
    freezes_left: 1,
  },
  badges: [],
};

export function DashboardPage() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [rewards, setRewards] = useState(DEFAULT_REWARDS);
  const [badgeCatalog, setBadgeCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      const [examRes, rewardRes] = await Promise.allSettled([
        listExams(),
        getRewards(),
      ]);

      if (examRes.status === "fulfilled") {
        setExams(examRes.value || []);
      } else {
        setError(getApiErrorMessage(examRes.reason, "Unable to load exams"));
      }

      if (rewardRes.status === "fulfilled") {
        setRewards(rewardRes.value.rewards || DEFAULT_REWARDS);
        setBadgeCatalog(rewardRes.value.badgeCatalog || []);
      }
    } finally {
      setLoading(false);
    }

    setReportLoading(true);
    try {
      const reportData = await getWeeklyReport();
      setReport(reportData);
    } catch {
      // Keep default zero-state report if summary endpoint fails or times out.
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handlePomodoroLogged(updatedRewards) {
    if (updatedRewards) {
      setRewards(updatedRewards);
    }
    try {
      const reportData = await getWeeklyReport();
      setReport(reportData);
    } catch {
      // Non-fatal if report refresh fails after reward save.
    }
  }

  return (
    <div className="space-y-6">
      <section className="notebook-sheet flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="nb-h1">
            Welcome, <span className="nb-highlight">{user?.name}</span>
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[15px] text-[var(--muted)]">
            <span>Timezone: {user?.timezone}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-bold text-[var(--cocoa)]">
              <LuTrophy size={16} aria-hidden="true" />
              {rewards?.xp ?? user?.xp ?? 0} XP
            </span>
          </p>
        </div>
        <Link to="/exams/new">
          <Button icon={LuPlus}>New exam plan</Button>
        </Link>
      </section>

      <Alert message={error} />

      {loading ? (
        <Spinner label="Loading your study dashboard..." />
      ) : (
        <>
          <RewardsBar rewards={rewards} badgeCatalog={badgeCatalog} />

          {exams.length === 0 ? (
            <section className="plain-card p-8 text-center">
              <h2 className="nb-h2">No exam plan created yet</h2>
              <p className="mt-1 mb-4 text-[15px] text-[var(--muted)]">
                Set your exam date, goal, weak subjects, and daily study time to get started.
              </p>
              <Link to="/exams/new">
                <Button icon={LuPlus}>Create your first exam</Button>
              </Link>
            </section>
          ) : (
            <section className="grid gap-4 md:grid-cols-2">
              {exams.map((exam) => (
                <Link
                  key={exam.id}
                  to={`/exams/${exam.id}`}
                  className="plain-card block transition hover:-translate-y-0.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="nb-h2">{exam.title}</h2>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="nb-pill nb-pill-days">
                        {formatDaysRemaining(exam.exam_date, user?.timezone)}
                      </span>
                      <span className="nb-pill">{exam.exam_date}</span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[15px] text-[var(--ink)]">{exam.goal}</p>
                  <div className="mt-4 flex flex-wrap gap-3 text-[13px] font-medium text-[var(--muted)]">
                    <span>{exam.daily_minutes} min/day</span>
                    <span>•</span>
                    <span>{exam.subject_count} subjects</span>
                    <span>•</span>
                    <span>{exam.topic_count} topics</span>
                  </div>
                </Link>
              ))}
            </section>
          )}

          <div className="grid gap-6 md:grid-cols-5">
            <div className="md:col-span-2">
              <PomodoroTimer onSessionLogged={handlePomodoroLogged} />
            </div>
            <div className="md:col-span-3">
              <WeeklyReportPanel report={report} loading={reportLoading} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
