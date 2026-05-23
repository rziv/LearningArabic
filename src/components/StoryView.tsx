import { Sparkles, Square, Volume2 } from "lucide-react";
import { SavedStory, StoryText, WordCandidate } from "../types";

type StoryViewProps = {
  approvedWords: WordCandidate[];
  selectableWords: WordCandidate[];
  persistedCount: number;
  selectedWordIds: string[];
  selectedStory: SavedStory | null;
  visibleStory: StoryText;
  currentStory: StoryText | null;
  error: string;
  isStoryLoading: boolean;
  isSpeaking: boolean;
  isAudioLoading: boolean;
  onToggleWord: (id: string) => void;
  onGenerate: () => void;
  onGenerateAnother: () => void;
  onSpeak: () => void;
  onStop: () => void;
  onBackToCurrent: () => void;
};

export function StoryView({
  approvedWords,
  selectableWords,
  persistedCount,
  selectedWordIds,
  selectedStory,
  visibleStory,
  currentStory,
  error,
  isStoryLoading,
  isSpeaking,
  isAudioLoading,
  onToggleWord,
  onGenerate,
  onGenerateAnother,
  onSpeak,
  onStop,
  onBackToCurrent,
}: StoryViewProps) {
  return (
    <section className="story-view" dir="rtl">
      <div className="section-title">
        <Volume2 size={24} />
        <div>
          <p>
            {selectedStory
              ? "Saved story"
              : `${selectableWords.length} selectable words · ${persistedCount} persisted support words available`}
          </p>
          <h2>Your Palestinian Arabic story</h2>
        </div>
      </div>

      {!selectedStory && (
        <div className="story-selector">
          <p>Choose the new words that must be in the story.</p>
          <div className="story-word-options">
            {selectableWords.map((word) => (
              <label key={word.id}>
                <input type="checkbox" checked={selectedWordIds.includes(word.id)} onChange={() => onToggleWord(word.id)} />
                <span>{word.arabicScript}</span>
                <small>{word.hebrew}</small>
              </label>
            ))}
          </div>
          <button className="primary" type="button" disabled={isStoryLoading} onClick={onGenerate}>
            <Sparkles size={18} />
            {isStoryLoading ? "Creating story..." : currentStory ? "Regenerate story" : "Create story"}
          </button>
        </div>
      )}

      {(selectedStory || currentStory) && (
        <div className="story-columns">
          <article>
            <h3>Spoken Palestinian Arabic</h3>
            <p>{visibleStory.arabic}</p>
          </article>
          <article>
            <h3>Hebrew translation</h3>
            <p>{visibleStory.hebrew}</p>
          </article>
        </div>
      )}

      {error && <p className="form-error">{error}</p>}

      <div className="actions">
        {(selectedStory || currentStory) &&
          (isSpeaking ? (
            <button type="button" className="secondary" onClick={onStop}>
              <Square size={18} />
              Stop
            </button>
          ) : (
            <button type="button" className="primary" disabled={isAudioLoading} onClick={onSpeak}>
              <Volume2 size={18} />
              {isAudioLoading ? "Creating audio..." : "Hear the story"}
            </button>
          ))}
        {!selectedStory && (
          <button type="button" className="secondary" onClick={onGenerateAnother} disabled={isStoryLoading || selectedWordIds.length === 0}>
            <Sparkles size={18} />
            Create another story
          </button>
        )}
        {selectedStory && (
          <button type="button" className="secondary" onClick={onBackToCurrent}>
            Back to current story
          </button>
        )}
      </div>
    </section>
  );
}
