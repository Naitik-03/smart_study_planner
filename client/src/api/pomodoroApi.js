import axiosClient from "./axiosClient.js";

export async function listPomodoroSessions() {
  const { data } = await axiosClient.get("/pomodoro");
  return data.sessions;
}

export async function recordPomodoroSession(payload) {
  const { data } = await axiosClient.post("/pomodoro", payload);
  return data;
}
