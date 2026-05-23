import { DraftPair, NormalizedEntry } from "../types";

export async function validateWords(candidates: DraftPair[]) {
  const response = await fetch("/api/normalize-words", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ candidates }),
  });
  const data = await response.json();

  if (!response.ok && !Array.isArray(data.entries)) {
    throw new Error(data.error || "OpenAI validation failed.");
  }

  return {
    warning: !response.ok && data.error ? String(data.error) : "",
    entries: data.entries as NormalizedEntry[],
  };
}
