import { useMemo, useState } from "react";
import {
  LuBookOpen,
  LuCheck,
  LuClipboardCheck,
  LuLayers,
  LuRefreshCw,
  LuRepeat,
  LuScale,
  LuVideo,
  LuX,
} from "react-icons/lu";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";
import { TopicVideoDropdown } from "../topics/TopicVideoDropdown.jsx";

const TYPE_CLASS = {
  study: "nb-type-study",
  revision: "nb-type-revision",
  mock: "nb-type-mock",
};

const STATUS_CLASS = {
  pending: "nb-pill",
  done: "nb-pill nb-pill-done",
  missed: "nb-pill nb-pill-missed",
};

const FILTER_OPTIONS = [
  { key: "all", label: "All", icon: LuLayers },
  { key: "study", label: "Study", icon: LuBookOpen },
  { key: "revision", label: "Revision", icon: LuRepeat },
  { key: "mock", label: "Mock", icon: LuClipboardCheck },
];

export function ScheduleBoard({
  tasks,
  warnings = [],
  uncoveredTopics = [],
  autoAdjustedCount = 0,
  rebalanceNotice = "",
  generating,
  rebalancing,
  busyTaskId,
  onGenerate,
  onReschedule,
  onUpdateTaskStatus,
}) {
  const [filterType, setFilterType] = useState("all");
  const [expandedTaskId, setExpandedTaskId] = useState(null);

  const groupedByDate = useMemo(() => {
    const filtered =
      filterType === "all"
        ? tasks
        : tasks.filter((task) => task.task_type === filterType);

    const map = new Map();
    for (const task of filtered) {
      if (!map.has(task.task_date)) {
        map.set(task.task_date, []);
      }
      map.get(task.task_date).push(task);
    }
    return Array.from(map.entries());
  }, [tasks, filterType]);

  return (
    <div className="space-y-4">
      {autoAdjustedCount > 0 && (
        <Alert
          variant="success"
          message={`${autoAdjustedCount} overdue task(s) were automatically moved to missed and your upcoming schedule has been rebalanced from today.`}
        />
      )}

      {rebalanceNotice && <Alert variant="success" message={rebalanceNotice} />}

      {warnings.map((msg, idx) => (
        <Alert key={idx} message={msg} />
      ))}

      {uncoveredTopics.length > 0 && (
        <div className="nb-suggestions-box text-[14px]">
          <p className="font-bold text-[var(--ink)]">Uncovered topics before exam date:</p>
          <ul className="mt-1 list-disc pl-5 text-[13px] text-[var(--ink)]">
            {uncoveredTopics.map((item) => (
              <li key={item.topicId}>
                {item.name} ({item.remainingMinutes} min remaining)
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = filterType === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-label={opt.label}
                onClick={() => setFilterType(opt.key)}
                className={`nb-btn nb-btn-sm ${
                  active ? "nb-btn-chalk" : "nb-btn-ghost"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="hidden md:inline">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tasks.length > 0 ? (
            <>
              {rebalancing ? (
                <Button type="button" variant="ghost" disabled className="text-[13px]">
                  <LuScale size={18} aria-hidden="true" />
                  Rebalancing...
                </Button>
              ) : (
                <IconButton
                  icon={LuScale}
                  label="Rebalance missed tasks"
                  variant="ghost"
                  size="md"
                  onClick={onReschedule}
                  disabled={generating}
                />
              )}

              {generating ? (
                <Button type="button" variant="primary" disabled className="text-[13px]">
                  <LuRefreshCw size={18} className="nb-spin" aria-hidden="true" />
                  Regenerating...
                </Button>
              ) : (
                <IconButton
                  icon={LuRefreshCw}
                  label="Regenerate schedule"
                  variant="primary"
                  size="md"
                  onClick={onGenerate}
                  disabled={rebalancing}
                />
              )}
            </>
          ) : (
            <Button
              type="button"
              onClick={onGenerate}
              disabled={generating || rebalancing}
            >
              <LuRefreshCw
                size={18}
                className={generating ? "nb-spin" : ""}
                aria-hidden="true"
              />
              {generating ? "Generating plan..." : "Generate schedule"}
            </Button>
          )}
        </div>
      </div>

      {groupedByDate.length === 0 ? (
        <div className="plain-card p-8 text-center">
          <h3 className="nb-h3">No scheduled sessions yet</h3>
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Click Generate schedule to build your daily study and revision timetable.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([date, dayTasks]) => (
            <div
              key={date}
              className="overflow-hidden rounded-[12px] border-2 border-[var(--ink)] bg-[#FFFDF6]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--ink)] bg-[var(--tan)] px-4 py-2.5">
                <span className="text-[14px] font-bold text-[var(--ink)]">{date}</span>
                <span className="text-[12px] font-semibold text-[var(--muted)]">
                  {dayTasks.length} slot(s) • 25m focus / 5m break
                </span>
              </div>

              <div>
                {dayTasks.map((task, idx) => {
                  const isOpen = expandedTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      className={`px-4 py-3 ${
                        idx > 0 ? "border-t border-dashed border-[var(--line)]" : ""
                      }`}
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`nb-type-tag capitalize ${
                              TYPE_CLASS[task.task_type] || TYPE_CLASS.study
                            }`}
                          >
                            {task.task_type}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTaskId(isOpen ? null : task.id)
                            }
                            className="text-left font-bold text-[var(--ink)] hover:text-[var(--cocoa)]"
                          >
                            {task.topic_name}
                          </button>
                          <span className="text-[13px] text-[var(--muted)]">
                            {task.subject_name}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <IconButton
                            icon={LuVideo}
                            label={isOpen ? "Hide topic videos" : "Show topic videos"}
                            variant={isOpen ? "chalk" : "ghost"}
                            onClick={() =>
                              setExpandedTaskId(isOpen ? null : task.id)
                            }
                          />
                          <span className="text-[13px] font-medium text-[var(--muted)]">
                            {task.minutes} min
                          </span>
                          <span
                            className={`capitalize ${
                              STATUS_CLASS[task.status] || STATUS_CLASS.pending
                            }`}
                          >
                            {task.status}
                          </span>

                          {task.status === "pending" && (
                            <>
                              <IconButton
                                icon={LuCheck}
                                label="Mark done"
                                variant="chalk"
                                disabled={busyTaskId === task.id}
                                onClick={() => onUpdateTaskStatus(task, "done")}
                              />
                              <IconButton
                                icon={LuX}
                                label="Mark missed"
                                variant="danger"
                                disabled={busyTaskId === task.id}
                                onClick={() => onUpdateTaskStatus(task, "missed")}
                              />
                            </>
                          )}
                        </div>
                      </div>

                      {isOpen && (
                        <TopicVideoDropdown
                          topicId={task.topic_id}
                          topicName={task.topic_name}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
