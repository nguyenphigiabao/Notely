import { FileText, Plus } from 'lucide-react';

interface EmptyStateProps {
  onCreateNote: () => void;
}

export function EmptyState({ onCreateNote }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        <FileText size={24} strokeWidth={1.6} />
      </div>
      <h3>No note selected</h3>
      <p>
        Select a note from the sidebar or create a new one to start writing in
        Markdown.
      </p>
      <button type="button" className="primary-btn" onClick={onCreateNote}>
        <Plus size={15} strokeWidth={2} />
        <span>New Note</span>
      </button>
    </div>
  );
}
