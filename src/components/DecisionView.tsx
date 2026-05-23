import { Headphones, Sparkles, Upload } from "lucide-react";

type DecisionViewProps = {
  onUploadAnother: () => void;
  onChooseStoryWords: () => void;
};

export function DecisionView({ onUploadAnother, onChooseStoryWords }: DecisionViewProps) {
  return (
    <section className="decision-view" dir="rtl">
      <div className="section-title">
        <Sparkles size={24} />
        <div>
          <p>All words from this picture are approved.</p>
          <h2>Do you want to upload another picture?</h2>
        </div>
      </div>
      <div className="actions decision-actions">
        <button type="button" className="secondary" onClick={onUploadAnother}>
          <Upload size={18} />
          Yes, upload another
        </button>
        <button type="button" className="primary" onClick={onChooseStoryWords}>
          <Headphones size={18} />
          No, choose story words
        </button>
      </div>
    </section>
  );
}
