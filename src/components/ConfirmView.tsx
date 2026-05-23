import { Check, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { WordCandidate } from "../types";

type ConfirmViewProps = {
  activeWord: WordCandidate;
  progressDone: number;
  progressTotal: number;
  editArabic: string;
  editArabicScript: string;
  editHebrew: string;
  isValidating: boolean;
  onArabicChange: (value: string) => void;
  onArabicScriptChange: (value: string) => void;
  onHebrewChange: (value: string) => void;
  onDelete: () => void;
  onSaveCorrection: () => void;
  onApprove: () => void;
};

export function ConfirmView({
  activeWord,
  progressDone,
  progressTotal,
  editArabic,
  editArabicScript,
  editHebrew,
  isValidating,
  onArabicChange,
  onArabicScriptChange,
  onHebrewChange,
  onDelete,
  onSaveCorrection,
  onApprove,
}: ConfirmViewProps) {
  return (
    <section className="confirm-view" dir="rtl">
      <div className="progress-line">
        <span style={{ width: `${Math.round((progressDone / Math.max(progressTotal, 1)) * 100)}%` }} />
      </div>

      <div className="section-title">
        <Pencil size={22} />
        <div>
          <p>
            Word {progressDone + 1} of {progressTotal} · {activeWord.sourceImage}
          </p>
          <h2>Is my understanding correct?</h2>
        </div>
      </div>

      <div className="approval-card">
        <label>
          Arabic word in Arabic letters
          <input dir="rtl" lang="ar" value={editArabicScript} onChange={(event) => onArabicScriptChange(event.target.value)} />
        </label>
        <label>
          Arabic word in Hebrew letters
          <input value={editArabic} onChange={(event) => onArabicChange(event.target.value)} />
        </label>
        <label>
          Hebrew meaning
          <input value={editHebrew} onChange={(event) => onHebrewChange(event.target.value)} />
        </label>
      </div>

      <div className="actions">
        <button type="button" className="secondary danger" onClick={onDelete}>
          <Trash2 size={18} />
          Delete this word
        </button>
        <button type="button" className="secondary" disabled={isValidating} onClick={onSaveCorrection}>
          <RotateCcw size={18} />
          {isValidating ? "Checking correction..." : "Save correction and ask again"}
        </button>
        <button className="primary" type="button" onClick={onApprove}>
          <Check size={18} />
          Approve this word
        </button>
      </div>
    </section>
  );
}
