import { useCallback, useEffect, useState } from "react";
import { LuPlus, LuUsers } from "react-icons/lu";
import { createRoom, getRoom, joinRoom, listRooms } from "../api/roomApi.js";
import { Alert } from "../components/common/Alert.jsx";
import { Button } from "../components/common/Button.jsx";
import { Spinner } from "../components/common/Spinner.jsx";
import { RoomSessionView } from "../features/rooms/RoomSessionView.jsx";
import { useSocket } from "../hooks/useSocket.js";
import { getApiErrorMessage } from "../utils/errorMessage.js";

export function RoomsPage() {
  const { socket, connected } = useSocket();
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadRooms = useCallback(async () => {
    try {
      const list = await listRooms();
      setRooms(list);
      if (list.length > 0 && !activeRoom) {
        const detailed = await getRoom(list[0].id);
        setActiveRoom(detailed);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load study rooms"));
    } finally {
      setLoading(false);
    }
  }, [activeRoom]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  async function handleCreateRoom(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await createRoom(roomName);
      setRoomName("");
      setActiveRoom(created);
      const list = await listRooms();
      setRooms(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create study room"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoinRoom(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const joined = await joinRoom(joinCode);
      setJoinCode("");
      setActiveRoom(joined);
      const list = await listRooms();
      setRooms(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to join study room"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSelectRoom(roomId) {
    setError("");
    try {
      const detailed = await getRoom(roomId);
      setActiveRoom(detailed);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to open room"));
    }
  }

  return (
    <div className="space-y-6">
      <section className="notebook-sheet">
        <h1 className="nb-h1">
          <span className="nb-highlight">Group Study Mode</span>
        </h1>
        <p className="mt-1.5 text-[15px] text-[var(--muted)]">
          Create a study room or join peers with a code for live presence and a shared Pomodoro timer.
        </p>
      </section>

      <Alert message={error} />

      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={handleCreateRoom} className="plain-card space-y-3">
          <h2 className="nb-h3">Create a room</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="e.g. Algorithms Sprint Room"
              minLength={2}
              required
              className="nb-input flex-1"
            />
            <Button type="submit" icon={LuPlus} disabled={submitting}>
              Create
            </Button>
          </div>
        </form>

        <form onSubmit={handleJoinRoom} className="plain-card space-y-3">
          <h2 className="nb-h3">Join with code</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter invite code"
              minLength={4}
              required
              className="nb-input flex-1 font-mono uppercase"
            />
            <Button type="submit" variant="ghost" icon={LuUsers} disabled={submitting}>
              Join
            </Button>
          </div>
        </form>
      </div>

      {loading ? (
        <Spinner label="Loading your study rooms..." />
      ) : rooms.length === 0 ? (
        <div className="plain-card p-8 text-center">
          <h2 className="nb-h2">No study rooms yet</h2>
          <p className="mt-1 text-[15px] text-[var(--muted)]">
            Create your own room above or join a classmate&apos;s room using their invite code.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <h2 className="nb-h3">Your Rooms</h2>
            <div className="space-y-2.5">
              {rooms.map((room) => {
                const isSelected = activeRoom?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => handleSelectRoom(room.id)}
                    style={{
                      backgroundColor: isSelected ? "var(--hl)" : "var(--paper)",
                    }}
                    className="plain-card w-full text-left transition-colors duration-200"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--ink)]">{room.name}</span>
                      <span className="nb-pill font-mono">{room.join_code}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-[var(--muted)]">
                      {room.member_count} member(s)
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            {activeRoom && (
              <div key={activeRoom.id} className="nb-fade-in">
                <RoomSessionView
                  room={activeRoom}
                  socket={socket}
                  connected={connected}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
