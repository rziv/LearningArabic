import { Sparkles } from "lucide-react";
import { WordCandidate } from "../types";
import { PersistedStoryPicker } from "./PersistedStoryPicker";

type CreateStoryViewProps = {
  persistedWords: WordCandidate[];
  selectedPersistedWordIds: string[];
  error: string;
  onTogglePersistedWord: (id: string) => void;
  onToggleAllPersistedWords: () => void;
  onClearPersistedWordsSelection: () => void;
  onCreatePersistedStory: () => void;
};

export function CreateStoryView({
  persistedWords,
  selectedPersistedWordIds,
  error,
  onTogglePersistedWord,
  onToggleAllPersistedWords,
  onClearPersistedWordsSelection,
  onCreatePersistedStory,
}: CreateStoryViewProps) {
  return (
    <section className="single-panel-view">
      <div className="section-title">
        <Sparkles size={24} />
        <div>
          <p>Select persisted words to force into the next story.</p>
          <h2>Create a new story</h2>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      {persistedWords.length === 0 ? (
        <p className="empty-bank">No approved words are persisted yet.</p>
      ) : (
        <PersistedStoryPicker
          persistedWords={persistedWords}
          selectedPersistedWordIds={selectedPersistedWordIds}
          onTogglePersistedWord={onTogglePersistedWord}
          onToggleAllPersistedWords={onToggleAllPersistedWords}
          onClearPersistedWordsSelection={onClearPersistedWordsSelection}
          onCreatePersistedStory={onCreatePersistedStory}
        />
      )}
    </section>
  );
}
