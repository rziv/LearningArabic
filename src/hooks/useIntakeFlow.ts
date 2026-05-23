import { ChangeEvent, FormEvent, RefObject, useState } from "react";
import { sampleMeeting10Pairs } from "../data/samples";
import { useOcr } from "./useOcr";
import { DraftPair } from "../types";
import { newId } from "../utils/ids";
import { emptyDraftPair, expandPluralShortcut, parsePairs } from "../utils/vocabulary";

type IntakeFlowOptions = {
  beginApprovalFromPairs: (pairs: DraftPair[]) => Promise<void>;
  onError: (message: string) => void;
};

export function useIntakeFlow({ beginApprovalFromPairs, onError }: IntakeFlowOptions) {
  const [imageUrl, setImageUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [draftPairs, setDraftPairs] = useState<DraftPair[]>([emptyDraftPair()]);
  const [showManualRows, setShowManualRows] = useState(false);
  const { isExtracting, ocrStatus, setOcrStatus, extractPairs } = useOcr();

  function resetIntake() {
    setImageUrl("");
    setImageName("");
    setDraftPairs([emptyDraftPair()]);
    setShowManualRows(false);
    setOcrStatus("");
  }

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(URL.createObjectURL(file));
    setImageName(file.name);
    setDraftPairs([emptyDraftPair()]);
    onError("");
    setShowManualRows(false);

    try {
      const pairs = await extractPairs(file);
      if (!pairs.length) {
        setDraftPairs([emptyDraftPair()]);
        onError("I could not extract clear word pairs from this image. Type or paste the pairs manually.");
        setOcrStatus("No clear pairs found.");
        setShowManualRows(true);
        return;
      }

      setDraftPairs(pairs);
      setOcrStatus(`Extracted ${pairs.length} candidates. Checking them with OpenAI...`);
      await beginApprovalFromPairs(pairs);
    } catch {
      setDraftPairs([emptyDraftPair()]);
      onError("OCR failed for this image. You can type or paste the pairs manually.");
      setOcrStatus("Extraction failed.");
      setShowManualRows(true);
    }
  }

  function updateDraft(id: string, field: "arabic" | "hebrew", value: string) {
    onError("");
    setDraftPairs((pairs) => pairs.map((pair) => (pair.id === id ? { ...pair, [field]: value } : pair)));
  }

  function removeDraft(id: string) {
    setDraftPairs((pairs) => (pairs.length === 1 ? [emptyDraftPair()] : pairs.filter((pair) => pair.id !== id)));
  }

  function importLines(event: ChangeEvent<HTMLTextAreaElement>) {
    const parsed = parsePairs(event.target.value);
    if (parsed.length) {
      setDraftPairs(parsed);
      onError("");
      setShowManualRows(true);
    }
  }

  async function loadSampleWords() {
    const samplePairs = sampleMeeting10Pairs.flatMap((pair) =>
      expandPluralShortcut(pair.arabic, pair.hebrew).map((expanded) => ({ ...expanded, id: newId("sample") })),
    );
    setDraftPairs(samplePairs);
    setShowManualRows(false);
    onError("");
    setOcrStatus("Checking the sample words with OpenAI...");
    await beginApprovalFromPairs(samplePairs);
  }

  async function startApproval(event: FormEvent) {
    event.preventDefault();
    const baseCandidates = draftPairs
      .flatMap((pair) => expandPluralShortcut(pair.arabic, pair.hebrew))
      .filter((pair) => pair.arabic && pair.hebrew);

    await beginApprovalFromPairs(baseCandidates);
  }

  function showNewManualRow() {
    setShowManualRows(true);
    setDraftPairs((pairs) => [...pairs, emptyDraftPair()]);
  }

  function startManualEntry() {
    resetIntake();
    setShowManualRows(true);
  }

  function resetForAnotherPicture(fileInputRef: RefObject<HTMLInputElement | null>) {
    resetIntake();
    fileInputRef.current?.click();
  }

  return {
    imageUrl,
    imageName,
    draftPairs,
    showManualRows,
    isExtracting,
    ocrStatus,
    setOcrStatus,
    resetIntake,
    handleImageChange,
    updateDraft,
    removeDraft,
    importLines,
    loadSampleWords,
    startApproval,
    showNewManualRow,
    startManualEntry,
    resetForAnotherPicture,
  };
}
