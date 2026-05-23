import { useMemo, useState } from "react";
import { generateStory } from "../api/storiesApi";
import { SavedStory, StoryText, WordCandidate } from "../types";
import { makeFallbackStory, pickConstantWords } from "../utils/story";

type StoryWorkflowOptions = {
  approvedWords: WordCandidate[];
  constantWords: WordCandidate[];
  saveStory: (story: StoryText, wordCount: number) => Promise<void>;
  onError: (message: string) => void;
};

export function useStoryWorkflow({ approvedWords, constantWords, saveStory, onError }: StoryWorkflowOptions) {
  const [storyVariant, setStoryVariant] = useState(0);
  const [currentStory, setCurrentStory] = useState<StoryText | null>(null);
  const [selectedStory, setSelectedStory] = useState<SavedStory | null>(null);
  const [selectedStoryWordIds, setSelectedStoryWordIds] = useState<string[]>([]);
  const [selectedPersistedWordIds, setSelectedPersistedWordIds] = useState<string[]>([]);
  const [isStoryLoading, setIsStoryLoading] = useState(false);

  const fallbackStory = useMemo(
    () => makeFallbackStory(approvedWords, storyVariant, constantWords),
    [approvedWords, storyVariant, constantWords],
  );
  const visibleStory = selectedStory ?? currentStory ?? fallbackStory;
  const storyWordPool = approvedWords.length > 0 ? approvedWords : constantWords;

  function resetStoryWorkflow() {
    setCurrentStory(null);
    setSelectedStory(null);
    setSelectedStoryWordIds([]);
    setSelectedPersistedWordIds([]);
  }

  function prepareApprovedWords(words: WordCandidate[]) {
    setSelectedStoryWordIds(words.map((word) => word.id));
    setCurrentStory(null);
  }

  function openSavedStory(story: SavedStory) {
    setSelectedStory(story);
    onError("");
  }

  function toggleStoryWord(id: string) {
    setSelectedStoryWordIds((ids) => (ids.includes(id) ? ids.filter((wordId) => wordId !== id) : [...ids, id]));
    setCurrentStory(null);
  }

  function togglePersistedWord(id: string) {
    setSelectedPersistedWordIds((ids) => (ids.includes(id) ? ids.filter((wordId) => wordId !== id) : [...ids, id]));
  }

  function toggleAllPersistedWords() {
    setSelectedPersistedWordIds(constantWords.map((word) => word.id));
  }

  function clearPersistedWordsSelection() {
    setSelectedPersistedWordIds([]);
  }

  function selectPersistedWordsForStory() {
    const selectedWords = constantWords.filter((word) => selectedPersistedWordIds.includes(word.id));

    if (!selectedWords.length) {
      onError("Choose at least one persisted word first.");
      return [];
    }

    setSelectedStoryWordIds(selectedWords.map((word) => word.id));
    setSelectedStory(null);
    setCurrentStory(null);
    return selectedWords;
  }

  async function generateStoryFromSelection(variantOffset = 0) {
    const requiredWords = storyWordPool.filter((word) => selectedStoryWordIds.includes(word.id));

    if (!requiredWords.length) {
      onError("Choose at least one approved word for the story.");
      return;
    }

    const requiredKeys = new Set(requiredWords.map((word) => word.id));
    const supportWords = [
      ...storyWordPool.filter((word) => !requiredKeys.has(word.id)),
      ...pickConstantWords(requiredWords, constantWords, storyVariant + variantOffset),
    ];

    setIsStoryLoading(true);
    onError("");

    try {
      const generated = await generateStory(requiredWords, supportWords);
      setCurrentStory(generated);
      await saveStory(generated, requiredWords.length);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Could not generate story.");
    } finally {
      setIsStoryLoading(false);
    }
  }

  function generateAnotherStory() {
    setStoryVariant((variant) => variant + 1);
    generateStoryFromSelection(1);
  }

  return {
    currentStory,
    selectedStory,
    selectedStoryWordIds,
    selectedPersistedWordIds,
    isStoryLoading,
    visibleStory,
    storyWordPool,
    setSelectedStory,
    setSelectedStoryWordIds,
    resetStoryWorkflow,
    prepareApprovedWords,
    openSavedStory,
    toggleStoryWord,
    togglePersistedWord,
    toggleAllPersistedWords,
    clearPersistedWordsSelection,
    selectPersistedWordsForStory,
    generateStoryFromSelection,
    generateAnotherStory,
  };
}
