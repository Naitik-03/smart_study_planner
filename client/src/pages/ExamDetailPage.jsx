import { useCallback, useEffect, useState } from "react";
import { LuArrowLeft, LuTrash2 } from "react-icons/lu";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { deleteExam, getExam } from "../api/examApi.js";
import { getExamReadiness } from "../api/reportApi.js";
import {
  generatePlan,
  getSchedule,
  rescheduleExam,
  updateTaskStatus,
} from "../api/taskApi.js";
import { updateTopicConfidence } from "../api/topicApi.js";
import { Alert } from "../components/common/Alert.jsx";
import { IconButton } from "../components/common/IconButton.jsx";
import { Spinner } from "../components/common/Spinner.jsx";
import { ScheduleBoard } from "../features/planner/ScheduleBoard.jsx";
import { ReadinessCard } from "../features/reports/ReadinessCard.jsx";
import { ConfidencePromptModal } from "../features/topics/ConfidencePromptModal.jsx";
import { PriorityList } from "../features/topics/PriorityList.jsx";
import { TopicManager } from "../features/topics/TopicManager.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { formatDaysRemaining } from "../utils/dateUtils.js";
import { getApiErrorMessage } from "../utils/errorMessage.js";

export function ExamDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [exam, setExam] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [readiness, setReadiness] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [uncoveredTopics, setUncoveredTopics] = useState([]);
  const [autoAdjustedCount, setAutoAdjustedCount] = useState(0);
  const [rebalanceNotice, setRebalanceNotice] = useState("");
  const [activeTab, setActiveTab] = useState(() =>
    searchParams.get("tab") === "topics" ? "topics" : "schedule"
  );
  const autoSuggestOnOpen = searchParams.get("suggest") === "1";
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [rebalancing, setRebalancing] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [confidenceTarget, setConfidenceTarget] = useState(null);
  const [savingConfidence, setSavingConfidence] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadExamData = useCallback(async () => {
    setError("");
    try {
      const [examData, scheduleData, readinessData] = await Promise.all([
        getExam(id),
        getSchedule(id),
        getExamReadiness(id),
      ]);
      setExam(examData);
      setTasks(scheduleData.tasks || []);
      setPriorities(scheduleData.priorities || []);
      setReadiness(readinessData);
      setAutoAdjustedCount(scheduleData.autoAdjustedCount || 0);
      if (scheduleData.warnings?.length) setWarnings(scheduleData.warnings);
      if (scheduleData.uncoveredTopics?.length) {
        setUncoveredTopics(scheduleData.uncoveredTopics);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load exam"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadExamData();
  }, [loadExamData]);

  async function handleGeneratePlan() {
    setError("");
    setRebalanceNotice("");
    setGenerating(true);
    try {
      const result = await generatePlan(id);
      setTasks(result.tasks || []);
      setPriorities(result.priorities || []);
      setWarnings(result.warnings || []);
      setUncoveredTopics(result.uncoveredTopics || []);
      setAutoAdjustedCount(0);
      setActiveTab("schedule");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to generate schedule"));
    } finally {
      setGenerating(false);
    }
  }

  async function handleReschedule() {
    setError("");
    setRebalanceNotice("");
    setRebalancing(true);
    try {
      const result = await rescheduleExam(id);
      setTasks(result.tasks || []);
      setPriorities(result.priorities || []);
      setWarnings(result.warnings || []);
      setUncoveredTopics(result.uncoveredTopics || []);
      setAutoAdjustedCount(result.missedCountUpdated || 0);
      setRebalanceNotice(
        result.missedCountUpdated > 0
          ? `Rebalanced ${result.missedCountUpdated} overdue task(s) and updated your timeline from today.`
          : "Timeline rebalanced from today around your completed and missed sessions."
      );
      await loadExamData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to rebalance schedule"));
    } finally {
      setRebalancing(false);
    }
  }

  async function handleUpdateTaskStatus(task, status) {
    setError("");
    setRebalanceNotice("");
    setBusyTaskId(task.id);
    try {
      const result = await updateTaskStatus(task.id, status);
      setTasks(result.tasks || []);
      setPriorities(result.priorities || []);
      if (result.warnings) setWarnings(result.warnings);
      if (result.uncoveredTopics) setUncoveredTopics(result.uncoveredTopics);
      if (status === "missed" && result.task?.transitioned) {
        setRebalanceNotice(
          `Marked "${task.topic_name}" as missed and updated your upcoming timeline.`
        );
      }
      await loadExamData();

      if (status === "done" && result.task?.transitioned) {
        setConfidenceTarget({
          topicId: task.topic_id,
          topicName: task.topic_name,
          initialRating: task.confidence || 3,
        });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update task status"));
    } finally {
      setBusyTaskId(null);
    }
  }

  async function handleSaveConfidence(rating) {
    if (!confidenceTarget) return;
    setSavingConfidence(true);
    setError("");
    try {
      const result = await updateTopicConfidence(confidenceTarget.topicId, rating);
      if (result.schedule) {
        setTasks(result.schedule.tasks || []);
        setPriorities(result.schedule.priorities || []);
      }
      setConfidenceTarget(null);
      await loadExamData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to save confidence rating"));
    } finally {
      setSavingConfidence(false);
    }
  }

  async function handleDeleteExam() {
    setDeleting(true);
    try {
      await deleteExam(id);
      navigate("/");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete exam"));
      setDeleting(false);
    }
  }

  if (loading) {
    return <Spinner label="Loading exam setup..." />;
  }

  if (error && !exam) {
    return (
      <div className="space-y-4">
        <Alert message={error} />
        <Link to="/" className="font-bold text-[var(--cocoa)] hover:underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const daysLeftLabel = exam ? formatDaysRemaining(exam.exam_date, user?.timezone) : "";

  return (
    <div className="space-y-6">
      <div className="notebook-sheet flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <IconButton
              icon={LuArrowLeft}
              label="Back to dashboard"
              variant="ghost"
              onClick={() => navigate("/")}
            />
            <span className="text-[13px] font-semibold text-[var(--muted)]">
              Back to dashboard
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="nb-h1">
              <span className="nb-highlight">{exam.title}</span>
            </h1>
            {daysLeftLabel && (
              <span className="nb-pill nb-pill-days">{daysLeftLabel}</span>
            )}
          </div>
          <p className="mt-1.5 text-[15px] text-[var(--ink)]">{exam.goal}</p>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="nb-pill">Exam date: {exam.exam_date}</span>
            <span className="nb-pill">Daily time: {exam.daily_minutes} min</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {exam.subjects.map((sub) => (
              <span
                key={sub.id}
                className={`nb-pill ${sub.is_weak ? "nb-pill-weak" : ""}`}
              >
                {sub.name}
                {sub.is_weak ? " • Weak" : ""}
              </span>
            ))}
          </div>
        </div>

        <IconButton
          icon={LuTrash2}
          label="Delete exam"
          variant="danger"
          size="md"
          onClick={handleDeleteExam}
          disabled={deleting}
        />
      </div>

      <Alert message={error} />

      <ReadinessCard readiness={readiness} />

      <div className="flex flex-wrap gap-2.5">
        {[
          { key: "schedule", label: `Schedule (${tasks.length})` },
          { key: "priorities", label: `Topic Priorities (${priorities.length})` },
          { key: "topics", label: `Manage Topics (${exam.topics.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`nb-btn nb-btn-sm ${
              activeTab === tab.key ? "nb-btn-chalk" : "nb-btn-ghost"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section key={activeTab} className="notebook-sheet nb-fade-in">
        {activeTab === "schedule" && (
          <ScheduleBoard
            tasks={tasks}
            warnings={warnings}
            uncoveredTopics={uncoveredTopics}
            autoAdjustedCount={autoAdjustedCount}
            rebalanceNotice={rebalanceNotice}
            generating={generating}
            rebalancing={rebalancing}
            busyTaskId={busyTaskId}
            onGenerate={handleGeneratePlan}
            onReschedule={handleReschedule}
            onUpdateTaskStatus={handleUpdateTaskStatus}
          />
        )}

        {activeTab === "priorities" && <PriorityList priorities={priorities} />}

        {activeTab === "topics" && (
          <TopicManager
            examId={exam.id}
            subjects={exam.subjects}
            topics={exam.topics}
            autoSuggest={autoSuggestOnOpen || exam.topics.length === 0}
            onTopicsChanged={loadExamData}
          />
        )}
      </section>

      <ConfidencePromptModal
        topicName={confidenceTarget?.topicName}
        initialRating={confidenceTarget?.initialRating}
        saving={savingConfidence}
        onSubmit={handleSaveConfidence}
        onClose={() => setConfidenceTarget(null)}
      />
    </div>
  );
}
