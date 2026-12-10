import { useState } from "react";
import { LuPlus, LuSave, LuTrash2 } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { createExam } from "../../api/examApi.js";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";
import { InputField } from "../../components/common/InputField.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { getTodayIso } from "../../utils/dateUtils.js";
import { getApiErrorMessage } from "../../utils/errorMessage.js";

export function ExamSetupWizard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const todayIso = getTodayIso(user?.timezone);
  const [title, setTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [goal, setGoal] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(120);
  const [subjects, setSubjects] = useState([{ name: "", isWeak: false }]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function addSubjectRow() {
    setSubjects((prev) => [...prev, { name: "", isWeak: false }]);
  }

  function removeSubjectRow(index) {
    setSubjects((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateSubject(index, patch) {
    setSubjects((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!examDate || examDate < todayIso) {
      setError("Exam date cannot be in the past.");
      return;
    }

    const cleanedSubjects = subjects
      .map((s) => ({ name: s.name.trim(), isWeak: Boolean(s.isWeak) }))
      .filter((s) => s.name.length > 0);

    if (cleanedSubjects.length === 0) {
      setError("Please add at least one subject.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createExam({
        title,
        examDate,
        goal,
        dailyMinutes: Number(dailyMinutes),
        subjects: cleanedSubjects,
      });
      navigate(`/exams/${created.id}?tab=topics&suggest=1`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create exam"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Alert message={error} />

      <div className="grid gap-4 md:grid-cols-2">
        <InputField
          id="exam-title"
          label="Exam title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. GATE CS 2027 or Spring Finals"
          minLength={2}
          required
        />
        <InputField
          id="exam-date"
          label="Exam date"
          type="date"
          value={examDate}
          min={todayIso}
          onChange={(e) => setExamDate(e.target.value)}
          required
        />
      </div>

      <InputField
        id="exam-goal"
        label="Target / study goal"
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        placeholder="e.g. Score 85%+ and complete all weak topics twice"
        minLength={2}
        required
      />

      <div>
        <label
          htmlFor="daily-minutes"
          className="mb-1.5 block text-[13px] font-semibold text-[var(--ink)]"
        >
          Daily available study time (minutes)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="daily-minutes"
            type="number"
            min={30}
            max={720}
            step={15}
            value={dailyMinutes}
            onChange={(e) => setDailyMinutes(e.target.value)}
            required
            className="nb-input w-32"
          />
          {[60, 120, 180, 240].map((preset) => {
            const active = Number(dailyMinutes) === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setDailyMinutes(preset)}
                className={`nb-btn nb-btn-sm ${
                  active ? "nb-btn-chalk" : "nb-btn-ghost"
                }`}
              >
                {preset / 60}h ({preset}m)
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="nb-h3">Subjects</h3>
            <p className="text-[13px] text-[var(--muted)]">
              Flag weak subjects so the priority engine allocates extra focus to them.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            icon={LuPlus}
            onClick={addSubjectRow}
          >
            Add subject
          </Button>
        </div>

        <div className="space-y-2.5">
          {subjects.map((subject, index) => (
            <div
              key={index}
              className="plain-card flex flex-col gap-2.5 p-3 md:flex-row md:items-center"
            >
              <input
                type="text"
                value={subject.name}
                onChange={(e) => updateSubject(index, { name: e.target.value })}
                placeholder={`Subject ${index + 1} (e.g. Algorithms)`}
                required
                className="nb-input flex-1"
              />
              <label className="flex items-center gap-2 text-[14px] font-medium text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={subject.isWeak}
                  onChange={(e) => updateSubject(index, { isWeak: e.target.checked })}
                  className="h-4 w-4"
                />
                Weak subject
              </label>
              {subjects.length > 1 && (
                <IconButton
                  icon={LuTrash2}
                  label="Remove subject"
                  variant="danger"
                  onClick={() => removeSubjectRow(index)}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={() => navigate("/")}>
          Cancel
        </Button>
        <Button type="submit" icon={LuSave} disabled={submitting}>
          {submitting ? "Saving exam..." : "Save and add topics"}
        </Button>
      </div>
    </form>
  );
}
