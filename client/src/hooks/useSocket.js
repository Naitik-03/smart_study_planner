import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const socketUrl = import.meta.env.VITE_SOCKET_URL;
if (!socketUrl) {
  throw new Error("Missing VITE_SOCKET_URL environment variable");
}

export function useSocket() {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const client = io(socketUrl, {
      withCredentials: true,
    });

    client.on("connect", () => setConnected(true));
    client.on("disconnect", () => setConnected(false));
    setSocket(client);

    return () => {
      client.disconnect();
    };
  }, []);

  return { socket, connected };
}
