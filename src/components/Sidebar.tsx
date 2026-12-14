import { FileText, Search, SquarePen, Trash2, X } from 'lucide-react';
import type { RefObject } from 'react';
import type { Note } from '../types/note';
import { formatNoteDate } from '../utils/format';

interface SidebarProps {
  notes: Note[];
  selectedNoteId: string | null;
  searchQuery: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onDeleteRequest: () => void;
  onSearchChange: (query: string) => void;
}

export function Sidebar({
  notes,
  selectedNoteId,
  searchQuery,
  searchInputRef,
  onSelectNote,
  onCreateNote,
  onDeleteRequest,
  onSearchChange,
}: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Notes sidebar">
      <div className="sidebar-top" data-tauri-drag-region>
        <div className="brand" data-tauri-drag-region>
          <span className="brand-mark" aria-hidden="true">
            <FileText size={13} strokeWidth={2.2} />
          </span>
          <span>Notely</span>
        </div>
      </div>

      <div className="sidebar-actions">
        <div className="sidebar-action-group">
          <button
            type="button"
            className="icon-btn"
            onClick={onCreateNote}
            title="New Note (Ctrl+N)"
            aria-label="New Note"
          >
            <SquarePen size={16} strokeWidth={1.8} />
          </button>
        </div>

        <button
          type="button"
          className="icon-btn danger"
          onClick={onDeleteRequest}
          disabled={!selectedNoteId}
          title="Delete Note"
          aria-label="Delete Note"
        >
          <Trash2 size={16} strokeWidth={1.8} />
        </button>
      </div>

      <div className="sidebar-search">
        <div className="search-input-wrap">
          <Search size={13} strokeWidth={2} aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes... (Ctrl+F)"
            aria-label="Search notes"
          />
          {searchQuery && (
            <button
              type="button"
              className="icon-btn"
              style={{ width: 20, height: 20 }}
              onClick={() => onSearchChange('')}
              title="Clear search"
              aria-label="Clear search"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="note-list" role="listbox" aria-label="Notes list">
        {notes.length === 0 ? (
          <div className="note-list-empty">
            {searchQuery.trim()
              ? 'No matching notes found.'
              : 'No notes yet. Click New Note to start.'}
          </div>
        ) : (
          notes.map((note) => {
            const isActive = note.id === selectedNoteId;
            return (
              <button
                key={note.id}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`note-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectNote(note.id)}
              >
                <span className="note-item-title">
                  {note.title.trim() || 'Untitled'}
                </span>
                <span className="note-item-date">
                  {formatNoteDate(note.updatedAt)}
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
