import axiosClient from "./axiosClient.js";

export async function listRooms() {
  const { data } = await axiosClient.get("/rooms");
  return data.rooms;
}

export async function createRoom(name) {
  const { data } = await axiosClient.post("/rooms", { name });
  return data.room;
}

export async function joinRoom(joinCode) {
  const { data } = await axiosClient.post("/rooms/join", { joinCode });
  return data.room;
}

export async function getRoom(roomId) {
  const { data } = await axiosClient.get(`/rooms/${roomId}`);
  return data.room;
}
