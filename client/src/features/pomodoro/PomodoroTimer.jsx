import { useCallback, useEffect, useState } from "react";
import { LuArmchair, LuCheckCheck, LuCoffee, LuPlay, LuTimer, LuX } from "react-icons/lu";
import { recordPomodoroSession } from "../../api/pomodoroApi.js";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";
import { getApiErrorMessage } from "../../utils/errorMessage.js";

const FOCUS_SEC = 25 * 60;
const SHORT_BREAK_SEC = 5 * 60;
const LONG_BREAK_SEC = 15 * 60;
const STORAGE_KEY = "slp_pomodoro_state";

function formatClock(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(clamped / 60)).padStart(2, "0");
  const secs = String(clamped % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

const MODE_OPTIONS = [
  { key: "focus", label: "Focus (25 min)", icon: LuTimer },
  { key: "short_break", label: "Short break (5 min)", icon: LuCoffee },
  { key: "long_break", label: "Long break (15 min)", icon: LuArmchair },
];

export function PomodoroTimer({ onSessionLogged }) {
  const [phase, setPhase] = useState("focus");
  const [roundsCompleted, setRoundsCompleted] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return saved?.startedAtMs || null;
    } catch {
      return null;
    }
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const durationSec =
    phase === "focus"
      ? FOCUS_SEC
      : phase === "long_break"
        ? LONG_BREAK_SEC
        : SHORT_BREAK_SEC;

  const elapsedSec = startedAtMs
    ? Math.max(0, Math.floor((nowMs - startedAtMs) / 1000))
    : 0;
  const remainingSec = Math.min(durationSec, Math.max(0, durationSec - elapsedSec));

  const persistState = useCallback((nextStartedAtMs, nextPhase, nextRounds) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          startedAtMs: nextStartedAtMs,
          phase: nextPhase,
          roundsCompleted: nextRounds,
        })
      );
    } catch {
      // Ignore storage quota errors in restricted browsers.
    }
  }, []);

  const handleCompleteRound = useCallback(async () => {
    if (!startedAtMs || saving) return;

    const currentStart = startedAtMs;
    setStartedAtMs(null);

    if (phase === "focus") {
      const nextRounds = roundsCompleted + 1;
      const nextPhase = nextRounds % 4 === 0 ? "long_break" : "short_break";
      setRoundsCompleted(nextRounds);
      setPhase(nextPhase);
      persistState(null, nextPhase, nextRounds);

      setSaving(true);
      setError("");
      try {
        const res = await recordPomodoroSession({
          startedAt: new Date(currentStart).toISOString(),
          endedAt: new Date().toISOString(),
          minutes: 25,
        });
        setStatusMsg("25-minute focus session logged (+10 XP).");
        if (onSessionLogged) await onSessionLogged(res.rewards);
      } catch (err) {
        setError(getApiErrorMessage(err, "Unable to save Pomodoro session"));
      } finally {
        setSaving(false);
      }
    } else {
      setPhase("focus");
      persistState(null, "focus", roundsCompleted);
      setStatusMsg("Break complete. Ready for your next 25-minute focus round.");
    }
  }, [startedAtMs, saving, phase, roundsCompleted, persistState, onSessionLogged]);

  useEffect(() => {
    if (!startedAtMs) return undefined;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [startedAtMs]);

  useEffect(() => {
    if (startedAtMs && remainingSec <= 0) {
      handleCompleteRound();
    }
  }, [startedAtMs, remainingSec, handleCompleteRound]);

  function handleStart() {
    setStatusMsg("");
    setError("");
    const start = Date.now();
    setNowMs(start);
    setStartedAtMs(start);
    persistState(start, phase, roundsCompleted);
  }

  function handleReset() {
    setStartedAtMs(null);
    setStatusMsg("");
    persistState(null, phase, roundsCompleted);
  }

  return (
    <section className="chalkboard flex h-full flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="nb-h3 chalkboard-title">Pomodoro Focus</h2>
          <span className="nb-pill">Round {roundsCompleted % 4}/4</span>
        </div>
        <p className="chalkboard-sub mt-1 text-[13px]">
          25m focus / 5m break • +10 XP per round
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {MODE_OPTIONS.map((item) => (
            <IconButton
              key={item.key}
              icon={item.icon}
              label={item.label}
              variant={phase === item.key ? "chalk" : "ghost"}
              disabled={Boolean(startedAtMs)}
              onClick={() => {
                setPhase(item.key);
                persistState(null, item.key, roundsCompleted);
              }}
            />
          ))}
        </div>

        <div className="my-6 text-center">
          <div className="font-script text-[84px] leading-none font-bold tracking-wider text-[var(--chalk)]">
            {formatClock(startedAtMs ? remainingSec : durationSec)}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <Alert message={error} />
        {statusMsg && <Alert variant="success" message={statusMsg} />}

        <div className="flex flex-wrap justify-center gap-3">
          {!startedAtMs ? (
            <Button
              variant="chalk"
              icon={LuPlay}
              onClick={handleStart}
              disabled={saving}
            >
              {phase === "focus" ? "Start focus" : "Start break"}
            </Button>
          ) : (
            <>
              <IconButton
                icon={LuX}
                label="Cancel"
                variant="ghost"
                size="md"
                onClick={handleReset}
                disabled={saving}
              />
              {phase === "focus" && (
                <IconButton
                  icon={LuCheckCheck}
                  label="Finish round early"
                  variant="chalk"
                  size="md"
                  onClick={handleCompleteRound}
                  disabled={saving}
                />
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
