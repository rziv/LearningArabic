import { Headphones, Home, Trash2 } from "lucide-react";
import { SavedStory, WordCandidate } from "../types";

type SidebarProps = {
  approvedWords: WordCandidate[];
  savedStories: SavedStory[];
  onHome: () => void;
  onOpenStory: (story: SavedStory) => void;
  onDeleteStory: (id: string) => void;
};

export function Sidebar({
  approvedWords,
  savedStories,
  onHome,
  onOpenStory,
  onDeleteStory,
}: SidebarProps) {
  return (
    <aside className="rail">
      <div className="brand">
        <button type="button" className="brand-mark" aria-label="Home" title="Home" onClick={onHome}>
          <Home size={20} />
        </button>
        <div>
          <p>Spoken Arabic</p>
          <h1>Story Builder</h1>
        </div>
      </div>

      <div className="metric">
        <span>Approved words</span>
        <strong>{approvedWords.length}</strong>
      </div>

      <div className="word-bank" dir="rtl">
        {approvedWords.length === 0 ? (
          <p className="empty-bank">Approved words will collect here.</p>
        ) : (
          approvedWords.map((word) => (
            <span className="word-chip" key={word.id}>
              {word.arabicScript}
              <small>{word.hebrew}</small>
            </span>
          ))
        )}
      </div>

      <div className="story-bank" dir="rtl">
        <p>Saved stories</p>
        {savedStories.length === 0 ? (
          <span className="empty-bank">Stories you create will appear here.</span>
        ) : (
          savedStories.map((story) => (
            <span className="story-chip" key={story.id}>
              <button type="button" onClick={() => onOpenStory(story)}>
                <Headphones size={15} />
                {new Date(story.createdAt).toLocaleDateString("he-IL")}
              </button>
              <button type="button" className="mini-delete" onClick={() => onDeleteStory(story.id)}>
                <Trash2 size={14} />
              </button>
            </span>
          ))
        )}
      </div>
    </aside>
  );
}
