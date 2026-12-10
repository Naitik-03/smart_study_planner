import axiosClient from "./axiosClient.js";

export async function getExamReadiness(examId) {
  const { data } = await axiosClient.get(`/exams/${examId}/readiness`);
  return data.readiness;
}

export async function getWeeklyReport(examId) {
  const params = examId ? { examId } : {};
  const { data } = await axiosClient.get("/reports/weekly", { params });
  return data.report;
}
