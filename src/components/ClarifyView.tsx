import { Pencil, Sparkles, Trash2 } from "lucide-react";
import { FormEvent } from "react";
import { ClarificationEntry } from "../types";

type ClarifyViewProps = {
  entries: ClarificationEntry[];
  resolvedCount: number;
  error: string;
  status: string;
  isValidating: boolean;
  onUpdate: (id: string, field: "editedArabicCandidate" | "editedHebrewMeaning", value: string) => void;
  onDelete: (id: string) => void;
  onSearchOne: (entry: ClarificationEntry) => void;
  onContinue: () => void;
  onBack: () => void;
  onSubmit: (event: FormEvent) => void;
};

export function ClarifyView({
  entries,
  resolvedCount,
  error,
  status,
  isValidating,
  onUpdate,
  onDelete,
  onSearchOne,
  onContinue,
  onBack,
  onSubmit,
}: ClarifyViewProps) {
  return (
    <form className="clarify-view" dir="rtl" onSubmit={onSubmit}>
      <div className="section-title">
        <Pencil size={22} />
        <div>
          <p>These words were not confident enough for approval.</p>
          <h2>Fix or delete</h2>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}
      {status && <p className="ocr-status">{status}</p>}

      <div className="clarify-list">
        {entries.map((entry) => (
          <div className="clarify-card" key={entry.id}>
            <p>I could not safely choose a real Arabic word for this one. Change the Hebrew meaning and search again, or delete it.</p>
            <label>
              Extracted Arabic candidate
              <input
                value={entry.editedArabicCandidate}
                onChange={(event) => onUpdate(entry.id, "editedArabicCandidate", event.target.value)}
              />
            </label>
            <label>
              Clear Hebrew meaning
              <input
                value={entry.editedHebrewMeaning}
                onChange={(event) => onUpdate(entry.id, "editedHebrewMeaning", event.target.value)}
              />
            </label>
            <div className="actions">
              <button type="button" className="secondary danger" onClick={() => onDelete(entry.id)}>
                <Trash2 size={18} />
                Delete
              </button>
              <button type="button" className="primary" disabled={isValidating} onClick={() => onSearchOne(entry)}>
                <Sparkles size={18} />
                {isValidating ? "Searching..." : "Search Arabic"}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="actions">
        <button type="button" className="secondary" onClick={onBack}>
          Back
        </button>
        {resolvedCount > 0 && (
          <button type="button" className="secondary" onClick={onContinue}>
            Continue with {resolvedCount} found
          </button>
        )}
        <button className="primary" type="submit" disabled={isValidating}>
          <Sparkles size={18} />
          {isValidating ? "Searching..." : "Search all"}
        </button>
      </div>
    </form>
  );
}
