import { useState } from "react";
import { LuVideo } from "react-icons/lu";
import { IconButton } from "../../components/common/IconButton.jsx";
import { TopicVideoDropdown } from "./TopicVideoDropdown.jsx";

export function PriorityList({ priorities }) {
  const [expandedTopicId, setExpandedTopicId] = useState(null);

  if (!priorities || priorities.length === 0) {
    return (
      <div className="plain-card p-8 text-center">
        <h3 className="nb-h3">No topic priorities yet</h3>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          Add topics first so the ranking engine can score confidence, weight, and forgetting risk.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[12px] border-2 border-[var(--ink)] bg-[#FFFDF6]">
      {priorities.map((topic, index) => {
        const pct = Math.round((topic.priorityScore || 0) * 100);
        const isOpen = expandedTopicId === topic.id;
        const isTopTwo = index < 2;

        return (
          <div
            key={topic.id}
            className={`p-4 ${
              index > 0 ? "border-t border-dashed border-[var(--line)]" : ""
            }`}
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    style={{
                      backgroundColor: isTopTwo ? "var(--hl)" : "var(--tan)",
                    }}
                    className="font-script inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--ink)] text-[22px] font-bold text-[var(--ink)]"
                  >
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedTopicId(isOpen ? null : topic.id)}
                    className="text-left font-bold text-[var(--ink)] hover:text-[var(--cocoa)]"
                  >
                    {topic.name}
                  </button>
                  <span className="nb-pill">{topic.subject_name}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(topic.priorityReasons || []).map((reason) => (
                    <span
                      key={reason}
                      className="rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted)]"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <IconButton
                  icon={LuVideo}
                  label={isOpen ? "Hide topic videos" : "Show topic videos"}
                  variant={isOpen ? "chalk" : "ghost"}
                  onClick={() => setExpandedTopicId(isOpen ? null : topic.id)}
                />
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-[var(--muted)]">Priority</p>
                  <p className="text-[15px] font-bold text-[var(--cocoa)]">{pct}%</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-[var(--muted)]">Confidence</p>
                  <p className="text-[15px] font-bold text-[var(--ink)]">
                    {topic.confidence}/5
                  </p>
                </div>
              </div>
            </div>

            {isOpen && (
              <TopicVideoDropdown topicId={topic.id} topicName={topic.name} />
            )}
          </div>
        );
      })}
    </div>
  );
}
