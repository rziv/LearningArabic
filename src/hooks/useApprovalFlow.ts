import { useState } from "react";
import { validateWords } from "../api/vocabularyApi";
import { ClarificationEntry, DraftPair, NormalizedEntry, WordCandidate } from "../types";
import { newId } from "../utils/ids";

type ApprovalFlowOptions = {
  imageName: string;
  existingWords: WordCandidate[];
  onStageChange: (stage: "upload" | "clarify" | "confirm" | "morePictures") => void;
  onStatus: (message: string) => void;
  onError: (message: string) => void;
  onBatchApproved: (words: WordCandidate[]) => Promise<void> | void;
  onResetStory: (words: WordCandidate[]) => void;
  showManualRows: () => void;
};

export function useApprovalFlow({
  imageName,
  existingWords,
  onStageChange,
  onStatus,
  onError,
  onBatchApproved,
  onResetStory,
  showManualRows,
}: ApprovalFlowOptions) {
  const [approvedWords, setApprovedWords] = useState<WordCandidate[]>([]);
  const [pendingWords, setPendingWords] = useState<WordCandidate[]>([]);
  const [resolvedEntries, setResolvedEntries] = useState<NormalizedEntry[]>([]);
  const [clarificationEntries, setClarificationEntries] = useState<ClarificationEntry[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [editArabic, setEditArabic] = useState("");
  const [editArabicScript, setEditArabicScript] = useState("");
  const [editHebrew, setEditHebrew] = useState("");
  const [isValidating, setIsValidating] = useState(false);

  const activeWord = pendingWords[activeIndex];
  const progressTotal = approvedWords.length + pendingWords.length;
  const progressDone = approvedWords.length;

  function normalizeWordKey(value: string) {
    return value
      .trim()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[إأآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function getWordKey(word: WordCandidate) {
    const normalizedArabicScript = normalizeWordKey(word.arabicScript);
    if (normalizedArabicScript) return `arabic-script:${normalizedArabicScript}`;

    return `fallback:${normalizeWordKey(word.arabic)}|${normalizeWordKey(word.hebrew)}`;
  }

  function wordAlreadyExists(word: WordCandidate) {
    const key = getWordKey(word);
    return [...existingWords, ...approvedWords].some((existingWord) => getWordKey(existingWord) === key);
  }

  function resetApprovalFlow() {
    setApprovedWords([]);
    setPendingWords([]);
    setResolvedEntries([]);
    setClarificationEntries([]);
    setActiveIndex(0);
    setEditArabic("");
    setEditArabicScript("");
    setEditHebrew("");
    setIsValidating(false);
  }

  function entryNeedsClarification(entry: NormalizedEntry) {
    return (
      entry.needsClarification ||
      entry.confidence === "low" ||
      !entry.hebrewLetters.trim() ||
      !entry.arabicScript.trim() ||
      !entry.hebrewMeaning.trim()
    );
  }

  function startApprovalFromEntries(entries: NormalizedEntry[]) {
    const candidates = entries
      .filter((entry) => !entryNeedsClarification(entry))
      .map((entry) => ({
        id: newId("word"),
        arabic: entry.hebrewLetters.trim(),
        arabicScript: entry.arabicScript.trim(),
        hebrew: entry.hebrewMeaning.trim(),
        sourceImage: imageName || "uploaded picture",
        approved: false,
      }))
      .filter((pair) => pair.arabic && pair.arabicScript && pair.hebrew);

    if (!candidates.length) {
      onError("OpenAI did not return any confident Arabic words yet. Change or delete the unclear words.");
      return;
    }

    setPendingWords(candidates);
    setActiveIndex(0);
    setEditArabic(candidates[0].arabic);
    setEditArabicScript(candidates[0].arabicScript);
    setEditHebrew(candidates[0].hebrew);
    onStatus("");
    onStageChange("confirm");
  }

  function handleNormalizedEntries(entries: NormalizedEntry[], previousResolved: NormalizedEntry[] = []) {
    const clearEntries = entries.filter((entry) => !entryNeedsClarification(entry));
    const unclearEntries = entries.filter(entryNeedsClarification);
    const nextResolved = [...previousResolved, ...clearEntries];

    if (unclearEntries.length) {
      setResolvedEntries(nextResolved);
      setClarificationEntries(
        unclearEntries.map((entry) => ({
          ...entry,
          id: newId("clarify"),
          editedArabicCandidate: entry.originalArabicCandidate || entry.hebrewLetters,
          editedHebrewMeaning: entry.originalHebrewMeaning || entry.hebrewMeaning,
        })),
      );
      onStatus("");
      onStageChange("clarify");
      return;
    }

    setResolvedEntries([]);
    setClarificationEntries([]);
    startApprovalFromEntries(nextResolved);
  }

  async function beginApprovalFromPairs(baseCandidates: DraftPair[]) {
    if (!baseCandidates.length) {
      onError("I need at least one Arabic word and Hebrew meaning before the approval phase can start.");
      return;
    }

    setIsValidating(true);
    onStatus("Checking the words with OpenAI...");
    onError("");

    try {
      const { warning, entries } = await validateWords(baseCandidates);
      if (warning) onError(warning);
      handleNormalizedEntries(entries);
    } catch (error) {
      onError(error instanceof Error ? error.message : "OpenAI validation failed.");
    } finally {
      setIsValidating(false);
    }
  }

  function updateClarification(id: string, field: "editedArabicCandidate" | "editedHebrewMeaning", value: string) {
    setClarificationEntries((entries) =>
      entries.map((entry) => (entry.id === id ? { ...entry, [field]: value } : entry)),
    );
  }

  function deleteClarification(id: string) {
    const remaining = clarificationEntries.filter((entry) => entry.id !== id);
    setClarificationEntries(remaining);

    if (remaining.length) return;

    if (resolvedEntries.length) {
      const entries = resolvedEntries;
      setResolvedEntries([]);
      startApprovalFromEntries(entries);
      return;
    }

    onStageChange("upload");
    showManualRows();
    onError("The unclear word was deleted. Add another word or upload another picture.");
  }

  async function searchClarification(entry: ClarificationEntry) {
    const candidate = {
      id: newId("clarified"),
      arabic: entry.editedArabicCandidate.trim(),
      hebrew: entry.editedHebrewMeaning.trim(),
    };

    if (!candidate.hebrew) {
      onError("Give the Hebrew meaning, then search again.");
      return;
    }

    setIsValidating(true);
    onError("");
    onStatus("Searching for the best Arabic match...");

    try {
      const { entries } = await validateWords([candidate]);
      const clearEntries = entries.filter((candidateEntry) => !entryNeedsClarification(candidateEntry));
      const unclearEntry = entries.find(entryNeedsClarification);

      if (clearEntries.length) {
        const nextResolved = [...resolvedEntries, ...clearEntries];
        const remaining = clarificationEntries.filter((item) => item.id !== entry.id);
        setResolvedEntries(nextResolved);
        setClarificationEntries(remaining);
        onStatus("");

        if (!remaining.length) {
          setResolvedEntries([]);
          startApprovalFromEntries(nextResolved);
        }
        return;
      }

      if (unclearEntry) {
        setClarificationEntries((items) =>
          items.map((item) =>
            item.id === entry.id
              ? {
                  ...unclearEntry,
                  id: item.id,
                  editedArabicCandidate: candidate.arabic,
                  editedHebrewMeaning: candidate.hebrew,
                }
              : item,
          ),
        );
      }

      onError("I still could not find a confident real Arabic match. Change the meaning again or delete this word.");
    } catch (error) {
      onError(error instanceof Error ? error.message : "OpenAI validation failed.");
    } finally {
      setIsValidating(false);
      onStatus("");
    }
  }

  function continueWithResolvedWords() {
    if (!resolvedEntries.length) {
      onError("There are no validated words yet. Search again or delete the unclear word.");
      return;
    }

    const entries = resolvedEntries;
    setClarificationEntries([]);
    setResolvedEntries([]);
    startApprovalFromEntries(entries);
  }

  async function submitClarifications() {
    const candidates = clarificationEntries
      .map((entry) => ({
        id: newId("clarified"),
        arabic: entry.editedArabicCandidate.trim(),
        hebrew: entry.editedHebrewMeaning.trim(),
      }))
      .filter((entry) => entry.arabic && entry.hebrew);

    if (!candidates.length) {
      onError("Please give a clearer Hebrew meaning before I search again.");
      return;
    }

    setIsValidating(true);
    onError("");
    onStatus("Searching again with the clarified meanings...");

    try {
      const { entries } = await validateWords(candidates);
      handleNormalizedEntries(entries, resolvedEntries);
    } catch (error) {
      onError(error instanceof Error ? error.message : "OpenAI validation failed.");
    } finally {
      setIsValidating(false);
    }
  }

  function moveToWord(index: number, words = pendingWords) {
    const nextWord = words[index];
    setActiveIndex(index);
    setEditArabic(nextWord?.arabic ?? "");
    setEditArabicScript(nextWord?.arabicScript ?? "");
    setEditHebrew(nextWord?.hebrew ?? "");
  }

  async function approveCurrent() {
    if (!activeWord) return;
    const corrected = {
      ...activeWord,
      arabic: editArabic.trim(),
      arabicScript: editArabicScript.trim(),
      hebrew: editHebrew.trim(),
      approved: true,
    };

    if (!corrected.arabic || !corrected.arabicScript || !corrected.hebrew) return;

    const remaining = pendingWords.filter((word) => word.id !== activeWord.id);

    if (wordAlreadyExists(corrected)) {
      setPendingWords(remaining);
      onError("This word already exists, so I skipped adding it.");

      if (remaining.length === 0) {
        if (approvedWords.length > 0) {
          await onBatchApproved(approvedWords);
          onResetStory(approvedWords);
          onStageChange("morePictures");
          return;
        }

        onStageChange("upload");
        return;
      }

      moveToWord(Math.min(activeIndex, remaining.length - 1), remaining);
      return;
    }

    const nextApprovedWords = [...approvedWords, corrected];
    setApprovedWords(nextApprovedWords);
    setPendingWords(remaining);

    if (remaining.length === 0) {
      await onBatchApproved(nextApprovedWords);
      onResetStory(nextApprovedWords);
      onStageChange("morePictures");
      return;
    }

    moveToWord(Math.min(activeIndex, remaining.length - 1), remaining);
  }

  function deleteCurrent() {
    if (!activeWord) return;

    const remaining = pendingWords.filter((word) => word.id !== activeWord.id);
    setPendingWords(remaining);

    if (remaining.length === 0) {
      onStageChange(approvedWords.length > 0 ? "morePictures" : "upload");
      onError(approvedWords.length > 0 ? "" : "All extracted words were deleted. Upload another picture or enter new word pairs.");
      return;
    }

    moveToWord(Math.min(activeIndex, remaining.length - 1), remaining);
  }

  async function saveCorrection() {
    if (!activeWord) return;

    setIsValidating(true);
    onError("");

    try {
      const { entries } = await validateWords([{ id: newId("correction"), arabic: editArabic.trim(), hebrew: editHebrew.trim() }]);
      const entry = entries.find((candidate) => !entryNeedsClarification(candidate));

      if (!entry) {
        setClarificationEntries(
          entries.map((candidate) => ({
            ...candidate,
            id: newId("clarify"),
            editedArabicCandidate: candidate.originalArabicCandidate || editArabic,
            editedHebrewMeaning: candidate.originalHebrewMeaning || editHebrew,
          })),
        );
        setResolvedEntries(
          pendingWords
            .filter((word) => word.id !== activeWord.id)
            .map((word) => ({
              hebrewLetters: word.arabic,
              arabicScript: word.arabicScript,
              hebrewMeaning: word.hebrew,
              confidence: "high",
              needsClarification: false,
              clarificationQuestion: "",
              originalArabicCandidate: word.arabic,
              originalHebrewMeaning: word.hebrew,
              note: "Already validated in the approval flow.",
            })),
        );
        onStageChange("clarify");
        return;
      }

      const corrected = {
        ...activeWord,
        arabic: entry.hebrewLetters.trim(),
        arabicScript: entry.arabicScript.trim(),
        hebrew: entry.hebrewMeaning.trim(),
      };
      setEditArabic(corrected.arabic);
      setEditArabicScript(corrected.arabicScript);
      setEditHebrew(corrected.hebrew);
      setPendingWords((words) => words.map((word) => (word.id === activeWord.id ? corrected : word)));
    } catch (error) {
      onError(error instanceof Error ? error.message : "OpenAI validation failed.");
    } finally {
      setIsValidating(false);
    }
  }

  return {
    approvedWords,
    pendingWords,
    activeWord,
    progressTotal,
    progressDone,
    clarificationEntries,
    resolvedCount: resolvedEntries.length,
    editArabic,
    editArabicScript,
    editHebrew,
    isValidating,
    setApprovedWords,
    setEditArabic,
    setEditArabicScript,
    setEditHebrew,
    resetApprovalFlow,
    beginApprovalFromPairs,
    updateClarification,
    deleteClarification,
    searchClarification,
    continueWithResolvedWords,
    submitClarifications,
    approveCurrent,
    deleteCurrent,
    saveCorrection,
  };
}
