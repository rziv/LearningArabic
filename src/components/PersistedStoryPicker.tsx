import { CheckSquare, Sparkles } from "lucide-react";
import { WordCandidate } from "../types";

type PersistedStoryPickerProps = {
  persistedWords: WordCandidate[];
  selectedPersistedWordIds: string[];
  onTogglePersistedWord: (id: string) => void;
  onToggleAllPersistedWords: () => void;
  onClearPersistedWordsSelection: () => void;
  onCreatePersistedStory: () => void;
};

export function PersistedStoryPicker({
  persistedWords,
  selectedPersistedWordIds,
  onTogglePersistedWord,
  onToggleAllPersistedWords,
  onClearPersistedWordsSelection,
  onCreatePersistedStory,
}: PersistedStoryPickerProps) {
  return (
    <div className="story-selector persisted-picker" dir="rtl">
      <div className="selector-header">
        <p>Create a story from persisted words</p>
        <div className="selector-actions">
          <button type="button" className="secondary compact" onClick={onToggleAllPersistedWords}>
            <CheckSquare size={16} />
            Check all
          </button>
          <button type="button" className="secondary compact" onClick={onClearPersistedWordsSelection}>
            Unselect all
          </button>
        </div>
      </div>
      <div className="story-word-options">
        {persistedWords.map((word) => (
          <label key={word.id}>
            <input
              type="checkbox"
              checked={selectedPersistedWordIds.includes(word.id)}
              onChange={() => onTogglePersistedWord(word.id)}
            />
            <span>{word.arabicScript}</span>
            <small>{word.hebrew}</small>
          </label>
        ))}
      </div>
      <button type="button" className="primary" onClick={onCreatePersistedStory}>
        <Sparkles size={18} />
        Create story from selected
      </button>
    </div>
  );
}
