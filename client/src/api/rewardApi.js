import axiosClient from "./axiosClient.js";

export async function getRewards() {
  const { data } = await axiosClient.get("/rewards");
  return data;
}
