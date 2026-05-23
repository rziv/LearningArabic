import { SavedStory, StoryText, WordCandidate } from "../types";

export async function loadStories() {
  const response = await fetch("/api/stories");
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not load saved stories.");
  }

  return Array.isArray(data.stories) ? (data.stories as SavedStory[]) : [];
}

export async function saveStory(story: StoryText, wordCount: number) {
  const response = await fetch("/api/stories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      story: {
        ...story,
        createdAt: new Date().toISOString(),
        wordCount,
      },
    }),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not save story.");
  }

  return Array.isArray(data.stories) ? (data.stories as SavedStory[]) : [];
}

export async function deleteStory(id: string) {
  const response = await fetch(`/api/stories/${encodeURIComponent(id)}`, { method: "DELETE" });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not delete story.");
  }

  return Array.isArray(data.stories) ? (data.stories as SavedStory[]) : [];
}

export async function generateStory(requiredWords: WordCandidate[], supportWords: WordCandidate[]) {
  const response = await fetch("/api/generate-story", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requiredWords, supportWords }),
  });
  const data = await response.json();

  if (!response.ok) {
    const missingWords = Array.isArray(data.missingRequiredWords)
      ? data.missingRequiredWords
          .map((word: { arabicScript?: string; hebrew?: string }) =>
            [word.arabicScript, word.hebrew].filter(Boolean).join(" - "),
          )
          .filter(Boolean)
      : [];
    const missingDetails = missingWords.length ? ` Missing words: ${missingWords.join(", ")}.` : "";
    throw new Error(`${data.error || "Could not generate story."}${missingDetails}`);
  }

  return {
    arabic: String(data.arabic || ""),
    hebrew: String(data.hebrew || ""),
  };
}

export async function fetchStoryAudio(text: string) {
  const response = await fetch("/api/story-audio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Audio generation failed." }));
    throw new Error(error.error || "Audio generation failed.");
  }

  return response.blob();
}
