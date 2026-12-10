import axiosClient from "./axiosClient.js";

export async function listExams() {
  const { data } = await axiosClient.get("/exams");
  return data.exams;
}

export async function getExam(examId) {
  const { data } = await axiosClient.get(`/exams/${examId}`);
  return data.exam;
}

export async function createExam(payload) {
  const { data } = await axiosClient.post("/exams", payload);
  return data.exam;
}

export async function deleteExam(examId) {
  const { data } = await axiosClient.delete(`/exams/${examId}`);
  return data;
}

export async function addSubject(examId, payload) {
  const { data } = await axiosClient.post(`/exams/${examId}/subjects`, payload);
  return data.subject;
}
