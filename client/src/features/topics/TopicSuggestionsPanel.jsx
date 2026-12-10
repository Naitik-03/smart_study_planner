import { useCallback, useEffect, useMemo, useState } from "react";
import { LuLightbulb, LuListPlus, LuLoaderCircle, LuX } from "react-icons/lu";
import { addTopics, suggestTopics } from "../../api/topicApi.js";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";
import { getApiErrorMessage } from "../../utils/errorMessage.js";

export function TopicSuggestionsPanel({
  examId,
  subjects = [],
  existingTopics = [],
  autoLoad = false,
  targetSubject = null,
  onTopicsSaved,
}) {
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");
  const [drafts, setDrafts] = useState([]);

  const existingKeys = useMemo(() => {
    return new Set(
      existingTopics.map((t) => `${t.subject_id}:${t.name.trim().toLowerCase()}`)
    );
  }, [existingTopics]);

  const fetchSuggestionsFor = useCallback(
    async (subjectIdParam) => {
      setError("");
      setLoading(true);
      try {
        const result = await suggestTopics(examId, subjectIdParam);
        setSource(result.source);
        const flattened = result.suggestions.flatMap((group) =>
          group.topics.map((topic, idx) => {
            const alreadyAdded = existingKeys.has(
              `${group.subjectId}:${topic.name.trim().toLowerCase()}`
            );
            return {
              key: `${group.subjectId}-${idx}-${topic.name}`,
              subjectId: group.subjectId,
              subjectName: group.subjectName,
              selected: !alreadyAdded,
              alreadyAdded,
              name: topic.name,
              weight: topic.weight,
              estMinutes: topic.estMinutes,
              confidence: topic.confidence ?? 3,
              reason: topic.reason,
            };
          })
        );
        setDrafts(flattened);
      } catch (err) {
        setError(getApiErrorMessage(err, "Unable to fetch topic suggestions"));
      } finally {
        setLoading(false);
      }
    },
    [examId, existingKeys]
  );

  useEffect(() => {
    if (targetSubject?.id) {
      setSelectedSubjectFilter(String(targetSubject.id));
      fetchSuggestionsFor(targetSubject.id);
    }
  }, [targetSubject?.id]);

  useEffect(() => {
    if (autoLoad && subjects.length > 0 && !targetSubject?.id) {
      fetchSuggestionsFor(undefined);
    }
  }, [autoLoad]);

  function handleSelectAll(checked) {
    setDrafts((prev) => prev.map((item) => ({ ...item, selected: checked })));
  }

  function toggleRow(key) {
    setDrafts((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, selected: !item.selected } : item
      )
    );
  }

  function updateRow(key, patch) {
    setDrafts((prev) =>
      prev.map((item) => (item.key === key ? { ...item, ...patch } : item))
    );
  }

  async function handleConfirmSave() {
    const chosen = drafts
      .filter((d) => d.selected && d.name.trim())
      .map((d) => ({
        subjectId: d.subjectId,
        name: d.name.trim(),
        weight: Number(d.weight),
        estMinutes: Number(d.estMinutes),
        confidence: Number(d.confidence),
      }));

    if (chosen.length === 0) {
      setError("Select at least one suggested topic to add.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await addTopics(examId, chosen);
      setDrafts([]);
      await onTopicsSaved();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to save suggested topics"));
    } finally {
      setSaving(false);
    }
  }

  const selectedCount = drafts.filter((d) => d.selected).length;

  return (
    <div className="space-y-4">
      <div className="plain-card flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="nb-h3">Subject topic suggestions</h3>
          <p className="text-[13px] text-[var(--muted)]">
            Select multiple relevant topics for any subject and add them in one click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSubjectFilter}
            onChange={(e) => {
              const nextVal = e.target.value;
              setSelectedSubjectFilter(nextVal);
              fetchSuggestionsFor(nextVal === "all" ? undefined : Number(nextVal));
            }}
            disabled={loading || saving || subjects.length === 0}
            className="nb-input w-auto py-1.5 text-[13px]"
          >
            <option value="all">All subjects</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>

          {loading ? (
            <Button
              type="button"
              variant="chalk"
              disabled
              className="text-[13px]"
            >
              <LuLoaderCircle size={18} className="nb-spin" aria-hidden="true" />
              Waiting for topics...
            </Button>
          ) : (
            <IconButton
              icon={LuLightbulb}
              label="Suggest topics"
              variant="chalk"
              size="md"
              onClick={() =>
                fetchSuggestionsFor(
                  selectedSubjectFilter === "all"
                    ? undefined
                    : Number(selectedSubjectFilter)
                )
              }
              disabled={saving || subjects.length === 0}
            />
          )}
        </div>
      </div>

      <Alert message={error} />

      {drafts.length > 0 && (
        <div className="nb-suggestions-box space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-bold text-[var(--cocoa)]">
              {selectedCount} of {drafts.length} selected (source: {source})
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectAll(true)}
                className="text-[13px] font-bold text-[var(--cocoa)] hover:underline"
              >
                Select all
              </button>
              <span className="text-[13px] text-[var(--muted)]">|</span>
              <button
                type="button"
                onClick={() => handleSelectAll(false)}
                className="text-[13px] font-bold text-[var(--muted)] hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="max-h-[440px] space-y-2 overflow-y-auto pr-1">
            {drafts.map((item) => (
              <div
                key={item.key}
                className={`flex flex-col gap-2 rounded-[10px] border-2 p-3 md:flex-row md:items-center ${
                  item.selected
                    ? "border-[var(--ink)] bg-[#FFFDF6]"
                    : "border-[var(--line)] bg-[var(--paper)] opacity-75"
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={() => toggleRow(item.key)}
                  className="h-4 w-4"
                />
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="nb-pill">{item.subjectName}</span>
                    {item.alreadyAdded && (
                      <span className="nb-pill nb-pill-done">Already added</span>
                    )}
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateRow(item.key, { name: e.target.value })}
                      className="nb-input flex-1 py-1 text-[14px]"
                    />
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">{item.reason}</p>
                </div>

                <div className="flex items-center gap-2 text-[12px] font-semibold">
                  <label className="flex items-center gap-1">
                    Wt
                    <select
                      value={item.weight}
                      onChange={(e) => updateRow(item.key, { weight: e.target.value })}
                      className="nb-input w-auto px-2 py-1 text-[12px]"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1">
                    Min
                    <input
                      type="number"
                      min={15}
                      max={360}
                      step={15}
                      value={item.estMinutes}
                      onChange={(e) => updateRow(item.key, { estMinutes: e.target.value })}
                      className="nb-input w-20 px-2 py-1 text-[12px]"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <IconButton
              icon={LuX}
              label="Dismiss"
              variant="ghost"
              size="md"
              onClick={() => setDrafts([])}
              disabled={saving}
            />
            <Button
              type="button"
              icon={LuListPlus}
              onClick={handleConfirmSave}
              disabled={saving || selectedCount === 0}
            >
              {saving
                ? "Adding..."
                : `Add ${selectedCount} selected topic${selectedCount === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
