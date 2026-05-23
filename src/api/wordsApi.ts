import { WordCandidate } from "../types";

export async function loadPersistedWords() {
  const response = await fetch("/api/constant-words");
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not load persisted words.");
  }

  return Array.isArray(data.words) ? (data.words as WordCandidate[]) : [];
}

export async function savePersistedWords(words: WordCandidate[]) {
  const response = await fetch("/api/constant-words", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ words }),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not save approved words.");
  }

  return Array.isArray(data.words) ? (data.words as WordCandidate[]) : [];
}

export async function deletePersistedWord(id: string) {
  const response = await fetch(`/api/constant-words/${encodeURIComponent(id)}`, { method: "DELETE" });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Could not delete persisted word.");
  }

  return Array.isArray(data.words) ? (data.words as WordCandidate[]) : [];
}
