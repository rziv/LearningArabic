import { Check, FileImage, Plus, Trash2, Upload } from "lucide-react";
import { ChangeEvent, FormEvent, RefObject } from "react";
import { DraftPair } from "../types";

type UploadViewProps = {
  mode: "picture" | "manual";
  imageUrl: string;
  imageName: string;
  draftPairs: DraftPair[];
  showManualRows: boolean;
  ocrStatus: string;
  error: string;
  isExtracting: boolean;
  isValidating: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onImportLines: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onShowManualRows: () => void;
  onUpdateDraft: (id: string, field: "arabic" | "hebrew", value: string) => void;
  onRemoveDraft: (id: string) => void;
  onLoadSampleWords: () => void;
  onStartApproval: (event: FormEvent) => void;
};

export function UploadView({
  mode,
  imageUrl,
  imageName,
  draftPairs,
  showManualRows,
  ocrStatus,
  error,
  isExtracting,
  isValidating,
  fileInputRef,
  onImageChange,
  onImportLines,
  onShowManualRows,
  onUpdateDraft,
  onRemoveDraft,
  onLoadSampleWords,
  onStartApproval,
}: UploadViewProps) {
  const isPictureMode = mode === "picture";

  return (
    <form className={isPictureMode ? "upload-grid" : "upload-grid single-intake"} onSubmit={onStartApproval}>
      <input
        ref={fileInputRef}
        className="hidden-input"
        type="file"
        accept="image/*"
        onChange={onImageChange}
      />

      {isPictureMode && (
        <button className="drop-zone" type="button" onClick={() => fileInputRef.current?.click()}>
          {imageUrl ? (
            <img src={imageUrl} alt="Uploaded word list" />
          ) : (
            <span>
              <Upload size={34} />
              Upload picture
            </span>
          )}
        </button>
      )}

      <div className="intake" dir="rtl">
        <div className="section-title">
          <FileImage size={22} />
          <div>
            <p>{isPictureMode ? `Lesson vocabulary · ${imageName || "No picture selected yet"}` : "Manual vocabulary entry"}</p>
            <h2>{isPictureMode ? "Add words from picture" : "Add words 1 by 1"}</h2>
          </div>
        </div>

        {isPictureMode && (
          <label className="paste-box">
            Batch import
            <textarea onChange={onImportLines} placeholder={"שו - מה\nבדכ - רוצה\nהסא - עכשיו"} />
          </label>
        )}

        {ocrStatus && <p className="ocr-status">{ocrStatus}</p>}
        {error && <p className="form-error">{error}</p>}

        {(showManualRows || !isPictureMode) && (
          <div className="draft-list">
            {draftPairs.map((pair) => (
              <div className="draft-row" key={pair.id}>
                <input
                  aria-label="Arabic word in Hebrew letters"
                  value={pair.arabic}
                  onChange={(event) => onUpdateDraft(pair.id, "arabic", event.target.value)}
                  placeholder="מילה בערבית"
                />
                <input
                  aria-label="Hebrew meaning"
                  value={pair.hebrew}
                  onChange={(event) => onUpdateDraft(pair.id, "hebrew", event.target.value)}
                  placeholder="משמעות בעברית"
                />
                <button type="button" className="icon-button" onClick={() => onRemoveDraft(pair.id)}>
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="actions">
          <button type="button" className="secondary" onClick={onShowManualRows}>
            <Plus size={18} />
            Add word
          </button>
          {isPictureMode && (
            <button type="button" className="secondary" onClick={onLoadSampleWords}>
              <FileImage size={18} />
              Load sample words
            </button>
          )}
          <button className="primary" type="submit" disabled={(isPictureMode && !imageUrl) || isExtracting || isValidating}>
            <Check size={18} />
            {isExtracting ? "Extracting..." : isValidating ? "Checking..." : "Start approval"}
          </button>
        </div>
      </div>
    </form>
  );
}
