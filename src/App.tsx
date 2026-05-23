import { FormEvent, useCallback, useRef, useState } from "react";
import { ClarifyView } from "./components/ClarifyView";
import { ConfirmView } from "./components/ConfirmView";
import { CreateStoryView } from "./components/CreateStoryView";
import { DecisionView } from "./components/DecisionView";
import { HomeView } from "./components/HomeView";
import { ManageWordsView } from "./components/ManageWordsView";
import { SavedStoriesView } from "./components/SavedStoriesView";
import { Sidebar } from "./components/Sidebar";
import { StoryView } from "./components/StoryView";
import { UploadView } from "./components/UploadView";
import { fetchWordAudio, fetchWordSentenceAudio } from "./api/wordAudioApi";
import { useApprovalFlow } from "./hooks/useApprovalFlow";
import { useAudioPlayer } from "./hooks/useAudioPlayer";
import { useIntakeFlow } from "./hooks/useIntakeFlow";
import { usePersistedData } from "./hooks/usePersistedData";
import { useStoryWorkflow } from "./hooks/useStoryWorkflow";
import { Stage, WordCandidate, WordSentence } from "./types";

export function App() {
  const [stage, setStage] = useState<Stage>("home");
  const [intakeError, setIntakeError] = useState("");
  const [intakeMode, setIntakeMode] = useState<"picture" | "manual">("picture");
  const [sentenceByWordId, setSentenceByWordId] = useState<Record<string, WordSentence>>({});
  const [loadingWordAudioId, setLoadingWordAudioId] = useState("");
  const [loadingSentenceAudioId, setLoadingSentenceAudioId] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const reportError = useCallback((message: string) => setIntakeError(message), []);
  const persisted = usePersistedData(reportError);
  const audio = useAudioPlayer(reportError);

  const approval = useApprovalFlow({
    imageName: "",
    existingWords: persisted.constantWords,
    onStageChange: (nextStage) => setStage(nextStage),
    onStatus: () => undefined,
    onError: reportError,
    onBatchApproved: persisted.saveWords,
    onResetStory: (words) => story.prepareApprovedWords(words),
    showManualRows: () => intake.showNewManualRow(),
  });

  const intake = useIntakeFlow({
    beginApprovalFromPairs: approval.beginApprovalFromPairs,
    onError: reportError,
  });

  const story = useStoryWorkflow({
    approvedWords: approval.approvedWords,
    constantWords: persisted.constantWords,
    saveStory: persisted.saveStory,
    onError: reportError,
  });

  function resetForAnotherPicture() {
    intake.resetForAnotherPicture(fileInputRef);
    approval.resetApprovalFlow();
    setIntakeError("");
    setIntakeMode("picture");
    setStage("upload");
  }

  function navigateHome() {
    story.setSelectedStory(null);
    audio.stopSpeaking();
    setIntakeError("");
    intake.setOcrStatus("");
    setStage("home");
  }

  function openPictureIntake() {
    approval.resetApprovalFlow();
    intake.resetIntake();
    setIntakeMode("picture");
    setIntakeError("");
    setStage("upload");
  }

  function openManualIntake() {
    approval.resetApprovalFlow();
    intake.startManualEntry();
    setIntakeMode("manual");
    setIntakeError("");
    setStage("manual");
  }

  function openCreateStory() {
    story.setSelectedStory(null);
    setIntakeError("");
    setStage("createStory");
  }

  function createStoryFromPersistedWords() {
    const selectedWords = story.selectPersistedWordsForStory();
    if (!selectedWords.length) return;

    approval.setApprovedWords(selectedWords);
    setStage("story");
  }

  async function handleDeleteStory(id: string) {
    try {
      await persisted.removeStory(id);
      if (story.selectedStory?.id === id) story.setSelectedStory(null);
    } catch (error) {
      reportError(error instanceof Error ? error.message : "Could not delete story.");
    }
  }

  async function handleDeletePersistedWord(id: string) {
    try {
      await persisted.removeWord(id);
      setSentenceByWordId((sentences) => {
        const nextSentences = { ...sentences };
        delete nextSentences[id];
        return nextSentences;
      });
    } catch (error) {
      reportError(error instanceof Error ? error.message : "Could not delete persisted word.");
    }
  }

  async function handleHearWord(word: WordCandidate) {
    setLoadingWordAudioId(word.id);
    setIntakeError("");

    try {
      const blob = await fetchWordAudio(word);
      await audio.playBlob(blob);
    } catch (error) {
      reportError(error instanceof Error ? error.message : "Could not play word audio.");
    } finally {
      setLoadingWordAudioId("");
    }
  }

  async function handleHearSentence(word: WordCandidate) {
    setLoadingSentenceAudioId(word.id);
    setIntakeError("");

    try {
      const sentence = await fetchWordSentenceAudio(word);
      setSentenceByWordId((sentences) => ({
        ...sentences,
        [word.id]: { arabic: sentence.arabic, hebrew: sentence.hebrew },
      }));
      await audio.playBlob(sentence.audio);
    } catch (error) {
      reportError(error instanceof Error ? error.message : "Could not play sentence audio.");
    } finally {
      setLoadingSentenceAudioId("");
    }
  }

  function openSavedStory(savedStory: Parameters<typeof story.openSavedStory>[0]) {
    story.openSavedStory(savedStory);
    setStage("story");
    intake.setOcrStatus("");
  }

  return (
    <main className="app-shell">
      <section className="workspace" aria-label="Arabic words approval workspace">
        <Sidebar
          approvedWords={approval.approvedWords}
          savedStories={persisted.savedStories}
          onHome={navigateHome}
          onOpenStory={openSavedStory}
          onDeleteStory={handleDeleteStory}
        />

        <section className="panel">
          {stage === "home" && (
            <HomeView
              onAddFromPicture={openPictureIntake}
              onAddManual={openManualIntake}
              onManageWords={() => setStage("manageWords")}
              onListenStories={() => setStage("savedStories")}
              onCreateStory={openCreateStory}
            />
          )}

          {(stage === "upload" || stage === "manual") && (
            <UploadView
              mode={intakeMode}
              imageUrl={intake.imageUrl}
              imageName={intake.imageName}
              draftPairs={intake.draftPairs}
              showManualRows={intake.showManualRows}
              ocrStatus={intake.ocrStatus}
              error={intakeError}
              isExtracting={intake.isExtracting}
              isValidating={approval.isValidating}
              fileInputRef={fileInputRef}
              onImageChange={intake.handleImageChange}
              onImportLines={intake.importLines}
              onShowManualRows={intake.showNewManualRow}
              onUpdateDraft={intake.updateDraft}
              onRemoveDraft={intake.removeDraft}
              onLoadSampleWords={intake.loadSampleWords}
              onStartApproval={intake.startApproval}
            />
          )}

          {stage === "manageWords" && (
            <ManageWordsView
              words={persisted.constantWords}
              sentenceByWordId={sentenceByWordId}
              loadingWordAudioId={loadingWordAudioId}
              loadingSentenceAudioId={loadingSentenceAudioId}
              onHearWord={handleHearWord}
              onHearSentence={handleHearSentence}
              onDeleteWord={handleDeletePersistedWord}
            />
          )}

          {stage === "savedStories" && (
            <SavedStoriesView
              stories={persisted.savedStories}
              isSpeaking={audio.isSpeaking}
              isAudioLoading={audio.isAudioLoading}
              onSpeak={(savedStory) => audio.speak(savedStory.arabic)}
              onStop={audio.stopSpeaking}
              onDeleteStory={handleDeleteStory}
            />
          )}

          {stage === "createStory" && (
            <CreateStoryView
              persistedWords={persisted.constantWords}
              selectedPersistedWordIds={story.selectedPersistedWordIds}
              error={intakeError}
              onTogglePersistedWord={story.togglePersistedWord}
              onToggleAllPersistedWords={story.toggleAllPersistedWords}
              onClearPersistedWordsSelection={story.clearPersistedWordsSelection}
              onCreatePersistedStory={createStoryFromPersistedWords}
            />
          )}

          {stage === "clarify" && (
            <ClarifyView
              entries={approval.clarificationEntries}
              resolvedCount={approval.resolvedCount}
              error={intakeError}
              status={intake.ocrStatus}
              isValidating={approval.isValidating}
              onUpdate={approval.updateClarification}
              onDelete={approval.deleteClarification}
              onSearchOne={approval.searchClarification}
              onContinue={approval.continueWithResolvedWords}
              onBack={() => setStage("upload")}
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                approval.submitClarifications();
              }}
            />
          )}

          {stage === "confirm" && approval.activeWord && (
            <ConfirmView
              activeWord={approval.activeWord}
              progressDone={approval.progressDone}
              progressTotal={approval.progressTotal}
              editArabic={approval.editArabic}
              editArabicScript={approval.editArabicScript}
              editHebrew={approval.editHebrew}
              isValidating={approval.isValidating}
              onArabicChange={approval.setEditArabic}
              onArabicScriptChange={approval.setEditArabicScript}
              onHebrewChange={approval.setEditHebrew}
              onDelete={approval.deleteCurrent}
              onSaveCorrection={approval.saveCorrection}
              onApprove={approval.approveCurrent}
            />
          )}

          {stage === "morePictures" && (
            <DecisionView
              onUploadAnother={resetForAnotherPicture}
              onChooseStoryWords={() => {
                story.setSelectedStory(null);
                setStage("story");
              }}
            />
          )}

          {stage === "story" && (
            <StoryView
              approvedWords={approval.approvedWords}
              selectableWords={story.storyWordPool}
              persistedCount={persisted.constantWords.length}
              selectedWordIds={story.selectedStoryWordIds}
              selectedStory={story.selectedStory}
              visibleStory={story.visibleStory}
              currentStory={story.currentStory}
              error={intakeError}
              isStoryLoading={story.isStoryLoading}
              isSpeaking={audio.isSpeaking}
              isAudioLoading={audio.isAudioLoading}
              onToggleWord={story.toggleStoryWord}
              onGenerate={() => story.generateStoryFromSelection()}
              onGenerateAnother={story.generateAnotherStory}
              onSpeak={() => audio.speak(story.visibleStory.arabic)}
              onStop={audio.stopSpeaking}
              onBackToCurrent={() => story.setSelectedStory(null)}
            />
          )}
        </section>
      </section>
    </main>
  );
}
