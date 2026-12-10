import axiosClient from "./axiosClient.js";

export async function generatePlan(examId) {
  const { data } = await axiosClient.post(`/exams/${examId}/plan`);
  return data;
}

export async function getSchedule(examId, params = {}) {
  const { data } = await axiosClient.get(`/exams/${examId}/schedule`, { params });
  return data;
}

export async function updateTaskStatus(taskId, status) {
  const { data } = await axiosClient.patch(`/tasks/${taskId}`, { status });
  return data;
}

export async function rescheduleExam(examId) {
  const { data } = await axiosClient.post(`/exams/${examId}/reschedule`);
  return data;
}
