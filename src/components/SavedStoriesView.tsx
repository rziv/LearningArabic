import { Headphones, Square, Trash2, Volume2 } from "lucide-react";
import { SavedStory } from "../types";

type SavedStoriesViewProps = {
  stories: SavedStory[];
  isSpeaking: boolean;
  isAudioLoading: boolean;
  onSpeak: (story: SavedStory) => void;
  onStop: () => void;
  onDeleteStory: (id: string) => void;
};

export function SavedStoriesView({
  stories,
  isSpeaking,
  isAudioLoading,
  onSpeak,
  onStop,
  onDeleteStory,
}: SavedStoriesViewProps) {
  return (
    <section className="single-panel-view" dir="rtl">
      <div className="section-title">
        <Headphones size={24} />
        <div>
          <p>{stories.length} saved stories</p>
          <h2>Listen to existing stories</h2>
        </div>
      </div>

      <div className="saved-story-list">
        {stories.length === 0 ? (
          <p className="empty-bank">Stories you create will appear here.</p>
        ) : (
          stories.map((story) => (
            <article key={story.id} className="saved-story-card">
              <div className="story-columns">
                <div>
                  <h3>Arabic</h3>
                  <p>{story.arabic}</p>
                </div>
                <div>
                  <h3>Hebrew</h3>
                  <p>{story.hebrew}</p>
                </div>
              </div>
              <div className="actions">
                {isSpeaking ? (
                  <button type="button" className="secondary" onClick={onStop}>
                    <Square size={18} />
                    Stop
                  </button>
                ) : (
                  <button type="button" className="primary" disabled={isAudioLoading} onClick={() => onSpeak(story)}>
                    <Volume2 size={18} />
                    {isAudioLoading ? "Creating audio..." : "Hear story"}
                  </button>
                )}
                <button type="button" className="secondary" onClick={() => onDeleteStory(story.id)}>
                  <Trash2 size={18} />
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
