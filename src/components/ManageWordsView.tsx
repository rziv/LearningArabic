import { MessageCircle, Search, Trash2, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { WordCandidate, WordSentence } from "../types";

type ManageWordsViewProps = {
  words: WordCandidate[];
  sentenceByWordId: Record<string, WordSentence>;
  loadingWordAudioId: string;
  loadingSentenceAudioId: string;
  onHearWord: (word: WordCandidate) => void;
  onHearSentence: (word: WordCandidate) => void;
  onDeleteWord: (id: string) => void;
};

export function ManageWordsView({
  words,
  sentenceByWordId,
  loadingWordAudioId,
  loadingSentenceAudioId,
  onHearWord,
  onHearSentence,
  onDeleteWord,
}: ManageWordsViewProps) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const filteredWords = useMemo(
    () =>
      words.filter((word) =>
        [word.hebrew, word.arabic, word.arabicScript].some((value) => value.toLowerCase().includes(normalizedQuery)),
      ),
    [words, normalizedQuery],
  );

  return (
    <section className="single-panel-view" dir="rtl">
      <div className="section-title">
        <Search size={24} />
        <div>
          <p>{words.length} approved persisted words</p>
          <h2>Manage existing words</h2>
        </div>
      </div>

      <label className="search-box">
        Search by Hebrew meaning or Arabic word
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="חפש..." />
      </label>

      <div className="managed-word-list">
        {filteredWords.length === 0 ? (
          <p className="empty-bank">No words match this search.</p>
        ) : (
          filteredWords.map((word) => (
            <article key={word.id} className="managed-word">
              <div>
                <small>Hebrew meaning</small>
                <strong>{word.hebrew}</strong>
              </div>
              <div>
                <small>Arabic in Hebrew letters</small>
                <strong>{word.arabic}</strong>
              </div>
              <div>
                <small>Arabic</small>
                <strong>{word.arabicScript}</strong>
              </div>
              <div className="word-audio-actions">
                <button type="button" className="icon-button" title="Hear word" onClick={() => onHearWord(word)}>
                  <Volume2 size={18} />
                </button>
                <button type="button" className="icon-button" title="Hear sentence" onClick={() => onHearSentence(word)}>
                  <MessageCircle size={18} />
                </button>
                <button type="button" className="icon-button" title="Delete word" onClick={() => onDeleteWord(word.id)}>
                  <Trash2 size={18} />
                </button>
              </div>
              {(loadingWordAudioId === word.id || loadingSentenceAudioId === word.id || sentenceByWordId[word.id]) && (
                <div className="managed-word-sentence">
                  {loadingWordAudioId === word.id && <small>Loading word audio...</small>}
                  {loadingSentenceAudioId === word.id && <small>Loading sentence audio...</small>}
                  {sentenceByWordId[word.id] && (
                    <>
                      <strong>{sentenceByWordId[word.id].arabic}</strong>
                      <span>{sentenceByWordId[word.id].hebrew}</span>
                    </>
                  )}
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
