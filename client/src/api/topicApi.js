import axiosClient from "./axiosClient.js";

export async function addTopics(examId, topics) {
  const { data } = await axiosClient.post(`/exams/${examId}/topics`, { topics });
  return data.topics;
}

export async function updateTopic(topicId, updates) {
  const { data } = await axiosClient.patch(`/topics/${topicId}`, updates);
  return data.topic;
}

export async function deleteTopic(topicId) {
  const { data } = await axiosClient.delete(`/topics/${topicId}`);
  return data;
}

export async function updateTopicConfidence(topicId, rating) {
  const { data } = await axiosClient.patch(`/topics/${topicId}/confidence`, { rating });
  return data;
}

export async function suggestTopics(examId, subjectId) {
  const payload = subjectId ? { subjectId } : {};
  const { data } = await axiosClient.post(`/exams/${examId}/topics/suggest`, payload, {
    timeout: 25000,
  });
  return data;
}

export async function getTopicVideos(topicId) {
  const { data } = await axiosClient.get(`/topics/${topicId}/videos`);
  return data;
}
