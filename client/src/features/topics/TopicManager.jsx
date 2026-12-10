import { useEffect, useState } from "react";
import { LuCheck, LuPencil, LuPlus, LuTrash2, LuVideo, LuX } from "react-icons/lu";
import { addSubject } from "../../api/examApi.js";
import {
  addTopics,
  deleteTopic,
  updateTopic,
  updateTopicConfidence,
} from "../../api/topicApi.js";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";
import { getApiErrorMessage } from "../../utils/errorMessage.js";
import { TopicSuggestionsPanel } from "./TopicSuggestionsPanel.jsx";
import { TopicVideoDropdown } from "./TopicVideoDropdown.jsx";

export function TopicManager({
  examId,
  subjects,
  topics,
  autoSuggest = false,
  onTopicsChanged,
  onTopicsMutated,
}) {
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectWeak, setNewSubjectWeak] = useState(false);
  const [addingSubject, setAddingSubject] = useState(false);
  const [suggestTargetSubject, setSuggestTargetSubject] = useState(null);

  const [subjectId, setSubjectId] = useState(() => String(subjects[0]?.id ?? ""));
  const [name, setName] = useState("");
  const [weight, setWeight] = useState(3);
  const [estMinutes, setEstMinutes] = useState(60);
  const [confidence, setConfidence] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [busyTopicId, setBusyTopicId] = useState(null);
  const [editingTopicId, setEditingTopicId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editWeight, setEditWeight] = useState(3);
  const [editMinutes, setEditMinutes] = useState(60);
  const [editConfidence, setEditConfidence] = useState(3);
  const [expandedVideoTopicId, setExpandedVideoTopicId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!subjectId && subjects[0]?.id) {
      setSubjectId(String(subjects[0].id));
    }
  }, [subjects, subjectId]);

  async function handleAddSubject(event) {
    event.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;

    setError("");
    setAddingSubject(true);
    try {
      const created = await addSubject(examId, {
        name: trimmed,
        isWeak: newSubjectWeak,
      });
      setNewSubjectName("");
      setNewSubjectWeak(false);
      setSubjectId(String(created.id));
      await onTopicsChanged();
      setSuggestTargetSubject(created);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to add subject"));
    } finally {
      setAddingSubject(false);
    }
  }

  async function handleAddTopic(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const trimmedName = name.trim();
      await addTopics(examId, [
        {
          subjectId: Number(subjectId),
          name: trimmedName,
          weight: Number(weight),
          estMinutes: Number(estMinutes),
          confidence: Number(confidence),
        },
      ]);
      setName("");
      await onTopicsChanged();
      onTopicsMutated?.(`Added topic "${trimmedName}".`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to add topic"));
    } finally {
      setSubmitting(false);
    }
  }

  function startEditing(topic) {
    setError("");
    setEditingTopicId(topic.id);
    setEditName(topic.name);
    setEditWeight(topic.weight);
    setEditMinutes(topic.est_minutes);
    setEditConfidence(topic.confidence);
  }

  function cancelEditing() {
    setEditingTopicId(null);
  }

  async function handleSaveEdit(event, topicId) {
    event.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) return;

    setError("");
    setBusyTopicId(topicId);
    try {
      await updateTopic(topicId, {
        name: trimmed,
        weight: Number(editWeight),
        estMinutes: Number(editMinutes),
        confidence: Number(editConfidence),
      });
      setEditingTopicId(null);
      await onTopicsChanged();
      onTopicsMutated?.(`Updated topic "${trimmed}".`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update topic"));
    } finally {
      setBusyTopicId(null);
    }
  }

  async function handleConfidenceChange(topicId, nextConfidence) {
    setError("");
    setBusyTopicId(topicId);
    try {
      await updateTopicConfidence(topicId, Number(nextConfidence));
      await onTopicsChanged();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update topic"));
    } finally {
      setBusyTopicId(null);
    }
  }

  async function handleDelete(topic) {
    setError("");
    setBusyTopicId(topic.id);
    try {
      await deleteTopic(topic.id);
      if (editingTopicId === topic.id) setEditingTopicId(null);
      await onTopicsChanged();
      onTopicsMutated?.(`Removed topic "${topic.name}".`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to remove topic"));
    } finally {
      setBusyTopicId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Alert message={error} />

      <form
        onSubmit={handleAddSubject}
        className="plain-card flex flex-col gap-3 md:flex-row md:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="new-subject-name"
            className="mb-1.5 block text-[13px] font-semibold text-[var(--ink)]"
          >
            Add another subject (auto-loads topic suggestions)
          </label>
          <input
            id="new-subject-name"
            type="text"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
            placeholder="e.g. Physics, Chemistry, Mathematics..."
            required
            className="nb-input"
          />
        </div>
        <label className="flex items-center gap-2 pb-2 text-[14px] font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={newSubjectWeak}
            onChange={(e) => setNewSubjectWeak(e.target.checked)}
            className="h-4 w-4"
          />
          Weak subject
        </label>
        <Button type="submit" icon={LuPlus} disabled={addingSubject}>
          {addingSubject ? "Adding..." : "Add subject"}
        </Button>
      </form>

      <TopicSuggestionsPanel
        examId={examId}
        subjects={subjects}
        existingTopics={topics}
        autoLoad={autoSuggest}
        targetSubject={suggestTargetSubject}
        onTopicsSaved={async () => {
          await onTopicsChanged();
          onTopicsMutated?.("New suggested topics were added to this exam.");
        }}
      />

      <form onSubmit={handleAddTopic} className="plain-card space-y-4">
        <h3 className="nb-h3">Add a custom topic</h3>
        <div className="grid gap-3 md:grid-cols-5">
          <div className="md:col-span-1">
            <label
              htmlFor="topic-subject"
              className="mb-1 block text-[12px] font-semibold text-[var(--muted)]"
            >
              Subject
            </label>
            <select
              id="topic-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="nb-input text-[14px]"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name} {sub.is_weak ? "(Weak)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="topic-name"
              className="mb-1 block text-[12px] font-semibold text-[var(--muted)]"
            >
              Topic name
            </label>
            <input
              id="topic-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dynamic Programming"
              required
              className="nb-input text-[14px]"
            />
          </div>

          <div>
            <label
              htmlFor="topic-weight"
              className="mb-1 block text-[12px] font-semibold text-[var(--muted)]"
            >
              Weight (1-5)
            </label>
            <select
              id="topic-weight"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="nb-input text-[14px]"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="topic-minutes"
              className="mb-1 block text-[12px] font-semibold text-[var(--muted)]"
            >
              Est. minutes
            </label>
            <input
              id="topic-minutes"
              type="number"
              min={15}
              max={600}
              step={15}
              value={estMinutes}
              onChange={(e) => setEstMinutes(e.target.value)}
              required
              className="nb-input text-[14px]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="topic-confidence"
              className="text-[13px] font-semibold text-[var(--muted)]"
            >
              Initial confidence (1-5):
            </label>
            <select
              id="topic-confidence"
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
              className="nb-input w-auto py-1.5 text-[14px]"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" icon={LuPlus} disabled={submitting || !subjects.length}>
            {submitting ? "Adding..." : "Add topic"}
          </Button>
        </div>
      </form>

      {topics.length === 0 ? (
        <div className="plain-card p-8 text-center">
          <h3 className="nb-h3">No topics added yet</h3>
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Select suggested topics above or add a custom topic to build your schedule.
          </p>
        </div>
      ) : (
        <div className="rounded-[12px] border-2 border-[var(--ink)] bg-[#FFFDF6]">
          {topics.map((topic, idx) => {
            const isVideoOpen = expandedVideoTopicId === topic.id;
            return (
              <div
                key={topic.id}
                className={`p-4 ${
                  idx > 0 ? "border-t border-dashed border-[var(--line)]" : ""
                }`}
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedVideoTopicId(isVideoOpen ? null : topic.id)
                        }
                        className="text-left font-bold text-[var(--ink)] hover:text-[var(--cocoa)]"
                      >
                        {topic.name}
                      </button>
                      <span className="nb-pill">{topic.subject_name}</span>
                      {topic.is_weak && (
                        <span className="nb-pill nb-pill-weak">Weak subject</span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] font-medium text-[var(--muted)]">
                      Weight {topic.weight}/5 • {topic.done_minutes}/{topic.est_minutes} min •
                      Stage {topic.revision_stage} • Missed {topic.missed_count}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--muted)]">
                      Confidence
                      <select
                        value={topic.confidence}
                        disabled={busyTopicId === topic.id}
                        onChange={(e) => handleConfidenceChange(topic.id, e.target.value)}
                        className="nb-input w-auto px-2 py-1 text-[12px]"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>

                    <IconButton
                      icon={LuPencil}
                      label="Edit topic"
                      variant={editingTopicId === topic.id ? "chalk" : "ghost"}
                      disabled={busyTopicId === topic.id}
                      onClick={() =>
                        editingTopicId === topic.id ? cancelEditing() : startEditing(topic)
                      }
                    />

                    <IconButton
                      icon={LuVideo}
                      label={isVideoOpen ? "Hide topic videos" : "Show topic videos"}
                      variant={isVideoOpen ? "chalk" : "ghost"}
                      onClick={() =>
                        setExpandedVideoTopicId(isVideoOpen ? null : topic.id)
                      }
                    />

                    <IconButton
                      icon={LuTrash2}
                      label="Delete topic"
                      variant="danger"
                      disabled={busyTopicId === topic.id}
                      onClick={() => handleDelete(topic)}
                    />
                  </div>
                </div>

                {editingTopicId === topic.id && (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, topic.id)}
                    className="mt-3 grid gap-2.5 rounded-[10px] border-2 border-[var(--ink)] bg-[var(--paper)] p-3 md:grid-cols-6 md:items-end"
                  >
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                        Topic name
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                        className="nb-input py-1 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                        Weight (1-5)
                      </label>
                      <select
                        value={editWeight}
                        onChange={(e) => setEditWeight(e.target.value)}
                        className="nb-input py-1 text-[13px]"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                        Est. minutes
                      </label>
                      <input
                        type="number"
                        min={15}
                        max={600}
                        step={15}
                        value={editMinutes}
                        onChange={(e) => setEditMinutes(e.target.value)}
                        required
                        className="nb-input py-1 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                        Confidence
                      </label>
                      <select
                        value={editConfidence}
                        onChange={(e) => setEditConfidence(e.target.value)}
                        className="nb-input py-1 text-[13px]"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <IconButton
                        icon={LuX}
                        label="Cancel edit"
                        variant="ghost"
                        onClick={cancelEditing}
                        disabled={busyTopicId === topic.id}
                      />
                      <Button
                        type="submit"
                        size="sm"
                        icon={LuCheck}
                        disabled={busyTopicId === topic.id}
                      >
                        Save
                      </Button>
                    </div>
                  </form>
                )}

                {isVideoOpen && (
                  <TopicVideoDropdown topicId={topic.id} topicName={topic.name} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
