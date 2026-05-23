import { useEffect, useState } from "react";
import { deletePersistedWord, loadPersistedWords, savePersistedWords } from "../api/wordsApi";
import { deleteStory, loadStories, saveStory as saveStoryApi } from "../api/storiesApi";
import { SavedStory, StoryText, WordCandidate } from "../types";

export function usePersistedData(onError: (message: string) => void) {
  const [constantWords, setConstantWords] = useState<WordCandidate[]>([]);
  const [savedStories, setSavedStories] = useState<SavedStory[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [words, stories] = await Promise.all([loadPersistedWords(), loadStories()]);
        setConstantWords(words);
        setSavedStories(stories);
      } catch {
        onError("Could not load persisted words or stories.");
      }
    }

    load();
  }, [onError]);

  async function saveWords(words: WordCandidate[]) {
    setConstantWords(await savePersistedWords(words));
  }

  async function removeWord(id: string) {
    setConstantWords(await deletePersistedWord(id));
  }

  async function saveStory(story: StoryText, wordCount: number) {
    setSavedStories(await saveStoryApi(story, wordCount));
  }

  async function removeStory(id: string) {
    setSavedStories(await deleteStory(id));
  }

  return {
    constantWords,
    savedStories,
    setSavedStories,
    saveWords,
    removeWord,
    saveStory,
    removeStory,
  };
}
