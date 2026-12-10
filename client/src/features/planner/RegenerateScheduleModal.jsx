import { LuCircleAlert, LuRefreshCw, LuX } from "react-icons/lu";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";

export function RegenerateScheduleModal({
  open,
  changeSummary,
  regenerating,
  onRegenerate,
  onClose,
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="regenerate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(46,31,22,0.55)] px-4"
    >
      <div className="notebook-sheet w-full max-w-md border-2 border-[var(--ink)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              style={{ backgroundColor: "var(--hl)" }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--ink)] text-[var(--ink)]"
            >
              <LuCircleAlert size={18} aria-hidden="true" />
            </span>
            <h3 id="regenerate-modal-title" className="nb-h2">
              <span className="nb-highlight">Topics changed</span>
            </h3>
          </div>
          <IconButton
            icon={LuX}
            label="Dismiss"
            variant="ghost"
            onClick={onClose}
            disabled={regenerating}
          />
        </div>

        <div
          style={{ backgroundColor: "#FBF0C4" }}
          className="mt-3 rounded-[10px] border-2 border-[var(--ink)] px-3.5 py-3 text-[14px] font-medium text-[var(--ink)]"
        >
          <p>
            {changeSummary ||
              "Your topics were modified after this schedule was generated."}
          </p>
          <p className="mt-1.5 font-bold">
            Can you regenerate your schedule so it includes your latest topics?
          </p>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={regenerating}>
            Later
          </Button>
          <Button
            variant="primary"
            onClick={onRegenerate}
            disabled={regenerating}
          >
            <LuRefreshCw
              size={18}
              className={regenerating ? "nb-spin" : ""}
              aria-hidden="true"
            />
            {regenerating ? "Regenerating..." : "Regenerate schedule"}
          </Button>
        </div>
      </div>
    </div>
  );
}
