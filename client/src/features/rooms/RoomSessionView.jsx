import { useEffect, useState } from "react";
import { LuCopy, LuPlay, LuRotateCcw } from "react-icons/lu";
import { Alert } from "../../components/common/Alert.jsx";
import { Button } from "../../components/common/Button.jsx";
import { IconButton } from "../../components/common/IconButton.jsx";

const SHARED_FOCUS_SEC = 25 * 60;

function formatClock(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(clamped / 60)).padStart(2, "0");
  const secs = String(clamped % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function RoomSessionView({ room, socket, connected }) {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [timerStartedAt, setTimerStartedAt] = useState(room?.timer_started_at || null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setNowMs(Date.now());
    setTimerStartedAt(room?.timer_started_at || null);
  }, [room]);

  useEffect(() => {
    if (!socket || !connected || !room?.id) return undefined;

    setError("");
    socket.emit("room:join", { roomId: room.id }, (ack) => {
      if (ack?.error) {
        setError(ack.error);
      } else if (ack?.timerStartedAt !== undefined) {
        setNowMs(Date.now());
        setTimerStartedAt(ack.timerStartedAt);
      }
    });

    const handlePresence = (payload) => {
      if (payload.roomId === room.id) {
        setOnlineUsers(payload.users || []);
      }
    };

    const handleTimerSync = (payload) => {
      if (payload.roomId === room.id) {
        setNowMs(Date.now());
        setTimerStartedAt(payload.timerStartedAt || null);
      }
    };

    socket.on("room:presence", handlePresence);
    socket.on("timer:sync", handleTimerSync);

    return () => {
      socket.off("room:presence", handlePresence);
      socket.off("timer:sync", handleTimerSync);
    };
  }, [socket, connected, room?.id]);

  useEffect(() => {
    if (!timerStartedAt) return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timerStartedAt]);

  const elapsedSec = timerStartedAt
    ? Math.max(0, Math.floor((nowMs - new Date(timerStartedAt).getTime()) / 1000))
    : 0;
  const remainingSec = timerStartedAt
    ? Math.min(SHARED_FOCUS_SEC, Math.max(0, SHARED_FOCUS_SEC - elapsedSec))
    : SHARED_FOCUS_SEC;

  function handleStartTimer() {
    if (!socket) return;
    socket.emit("timer:start", { roomId: room.id }, (ack) => {
      if (ack?.error) setError(ack.error);
    });
  }

  function handleResetTimer() {
    if (!socket) return;
    socket.emit("timer:reset", { roomId: room.id }, (ack) => {
      if (ack?.error) setError(ack.error);
    });
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(room.join_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  }

  return (
    <div className="notebook-sheet space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="nb-h2">{room.name}</h2>
          <p className="mt-1 text-[13px] font-medium text-[var(--muted)]">
            Socket status: {connected ? "Connected" : "Connecting..."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="nb-pill font-mono text-[13px]">{room.join_code}</span>
          <IconButton
            icon={LuCopy}
            label={copied ? "Copied invite code" : "Copy invite code"}
            variant="ghost"
            onClick={handleCopyCode}
          />
        </div>
      </div>

      <Alert message={error} />

      <div className="chalkboard text-center">
        <p className="chalkboard-sub text-[12px] font-bold tracking-wider uppercase">
          Shared Group Pomodoro (25m)
        </p>
        <div className="font-script my-3 text-[84px] leading-none font-bold text-[var(--chalk)]">
          {formatClock(remainingSec)}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          {!timerStartedAt || remainingSec === 0 ? (
            <Button
              variant="chalk"
              icon={LuPlay}
              onClick={handleStartTimer}
              disabled={!connected}
            >
              Start shared focus round
            </Button>
          ) : (
            <IconButton
              icon={LuRotateCcw}
              label="Reset shared timer"
              variant="ghost"
              size="md"
              onClick={handleResetTimer}
              disabled={!connected}
            />
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="plain-card">
          <h3 className="nb-h3">Online now ({onlineUsers.length})</h3>
          {onlineUsers.length === 0 ? (
            <p className="mt-2 text-[13px] text-[var(--muted)]">
              Waiting for active peers...
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {onlineUsers.map((u) => (
                <li
                  key={u.id}
                  className="flex items-center gap-2 text-[14px] font-medium text-[var(--ink)]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: "var(--ok)" }}
                  />
                  <span>{u.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="plain-card">
          <h3 className="nb-h3">Room members ({room.members?.length || 0})</h3>
          <ul className="mt-2 space-y-1.5 text-[14px] font-medium text-[var(--ink)]">
            {(room.members || []).map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
