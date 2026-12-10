// Keep prompts strictly anonymized: never include student names, emails, or account IDs.
export function buildTopicSuggestionPrompt({ title, goal, dailyMinutes, subjects }) {
  const subjectLines = subjects
    .map((s) => `- ${s.name}${s.is_weak ? " (marked as weak)" : ""}`)
    .join("\n");

  return [
    "Suggest a practical, structured exam syllabus topic breakdown.",
    `Exam: ${title}`,
    `Goal: ${goal}`,
    `Daily study time: ${dailyMinutes} minutes`,
    "Subjects:",
    subjectLines,
    "Return 3 to 5 focused topics per subject with exam weight (1 to 5), estimated minutes (30 to 180), and a concise 1-sentence reason.",
  ].join("\n");
}

export function buildWeeklySummaryPrompt({ stats }) {
  return [
    "Write a concise, supportive 2-sentence weekly study progress summary and 1 actionable focus tip.",
    `Planned minutes: ${stats.plannedMinutes}`,
    `Completed minutes: ${stats.completedMinutes}`,
    `Tasks completed: ${stats.tasksDone}`,
    `Tasks missed: ${stats.tasksMissed}`,
    `Average topic confidence (1-5): ${stats.averageConfidence}`,
    "Do not predict exam marks or promise outcomes.",
  ].join("\n");
}
