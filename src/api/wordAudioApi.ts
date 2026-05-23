import { WordCandidate } from "../types";

async function fetchAudioBlob(audioUrl: string) {
  const response = await fetch(audioUrl);

  if (!response.ok) {
    throw new Error("Could not load cached audio.");
  }

  return response.blob();
}

export async function fetchWordAudio(word: WordCandidate) {
  const response = await fetch("/api/word-audio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word }),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not create word audio.");
  }

  return fetchAudioBlob(String(data.audioUrl || ""));
}

export async function fetchWordSentenceAudio(word: WordCandidate) {
  const response = await fetch("/api/word-sentence-audio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word }),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not create sentence audio.");
  }

  return {
    arabic: String(data.arabic || ""),
    hebrew: String(data.hebrew || ""),
    audio: await fetchAudioBlob(String(data.audioUrl || "")),
  };
}
