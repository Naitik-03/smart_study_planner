import axiosClient from "./axiosClient.js";

export async function registerUser(payload) {
  const { data } = await axiosClient.post("/auth/register", payload);
  return data.user;
}

export async function loginUser(payload) {
  const { data } = await axiosClient.post("/auth/login", payload);
  return data.user;
}

export async function logoutUser() {
  const { data } = await axiosClient.post("/auth/logout");
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await axiosClient.get("/auth/me");
  return data.user;
}
