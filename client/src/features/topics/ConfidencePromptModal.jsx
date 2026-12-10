import { useState } from "react";
import { LuCheck, LuX } from "react-icons/lu";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";

const RATING_LABELS = [
  { rating: 1, label: "1 - Need full review" },
  { rating: 2, label: "2 - Still shaky" },
  { rating: 3, label: "3 - Moderate" },
  { rating: 4, label: "4 - Good grasp" },
  { rating: 5, label: "5 - Mastered" },
];

export function ConfidencePromptModal({
  topicName,
  initialRating = 3,
  onSubmit,
  onClose,
  saving,
}) {
  const [rating, setRating] = useState(initialRating);

  if (!topicName) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(46,31,22,0.55)] px-4">
      <div className="notebook-sheet w-full max-w-md border-2 border-[var(--ink)]">
        <div className="flex items-start justify-between gap-3">
          <h3 className="nb-h2">
            Confidence on <span className="nb-highlight">{topicName}</span>
          </h3>
          <IconButton
            icon={LuX}
            label="Dismiss"
            variant="ghost"
            onClick={onClose}
            disabled={saving}
          />
        </div>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          Your rating adjusts your spaced repetition stage (1–2 resets, 3 repeats, 4–5 advances).
        </p>

        <div className="mt-4 space-y-2">
          {RATING_LABELS.map((item) => {
            const active = rating === item.rating;
            return (
              <button
                key={item.rating}
                type="button"
                onClick={() => setRating(item.rating)}
                style={{
                  backgroundColor: active ? "var(--hl)" : "#FFFDF6",
                }}
                className="flex w-full items-center justify-between rounded-[10px] border-2 border-[var(--ink)] px-3.5 py-2.5 text-left text-[14px] font-bold text-[var(--ink)] transition"
              >
                <span>{item.label}</span>
                {active && <LuCheck size={16} aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Skip
          </Button>
          <Button icon={LuCheck} onClick={() => onSubmit(rating)} disabled={saving}>
            {saving ? "Saving..." : "Save confidence"}
          </Button>
        </div>
      </div>
    </div>
  );
}
