import { getCurrentWindow } from '@tauri-apps/api/window';
import { Minus, Settings, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isTauriEnv } from '../services/noteStorage';
import type { Note, SaveStatus } from '../types/note';
import { formatNoteDate } from '../utils/format';

interface TitleBarProps {
  note: Note | null;
  wordCount: number;
  charCount: number;
  saveStatus: SaveStatus;
  onRenameNote: (id: string, newTitle: string) => void;
  onOpenSettings: () => void;
}

export function TitleBar({
  note,
  wordCount,
  charCount,
  saveStatus,
  onRenameNote,
  onOpenSettings,
}: TitleBarProps) {
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isEditingTitle = Boolean(note && editingNoteId === note.id);

  useEffect(() => {
    if (isEditingTitle) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditingTitle]);

  const commitRename = () => {
    if (!note) return;
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== note.title) {
      onRenameNote(note.id, trimmed);
    }
    setEditingNoteId(null);
  };

  const handleMinimize = () => {
    if (isTauriEnv()) void getCurrentWindow().minimize();
  };

  const handleMaximize = () => {
    if (isTauriEnv()) void getCurrentWindow().toggleMaximize();
  };

  const handleClose = () => {
    if (isTauriEnv()) void getCurrentWindow().close();
  };

  const statusLabel =
    saveStatus === 'saving'
      ? 'Saving...'
      : saveStatus === 'error'
        ? 'Save failed'
        : saveStatus === 'unsaved'
          ? 'Unsaved'
          : 'Saved';

  const dateTooltip = note
    ? `Created: ${formatNoteDate(note.createdAt)}\nModified: ${formatNoteDate(note.updatedAt)}\nClick to rename`
    : '';

  return (
    <header className="titlebar" data-tauri-drag-region>
      <div className="titlebar-left" data-tauri-drag-region>
        {note && (
          <span className={`save-badge ${saveStatus === 'error' ? 'error' : ''}`}>
            {statusLabel}
          </span>
        )}
      </div>

      <div className="titlebar-center" data-tauri-drag-region>
        {note &&
          (isEditingTitle ? (
            <input
              ref={inputRef}
              type="text"
              className="note-title-input"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') {
                  setEditingNoteId(null);
                }
              }}
              aria-label="Rename note"
            />
          ) : (
            <button
              type="button"
              className="note-title-btn"
              onClick={() => {
                setDraftTitle(note.title);
                setEditingNoteId(note.id);
              }}
              title={dateTooltip}
            >
              {note.title.trim() || 'Untitled'}
            </button>
          ))}
      </div>

      <div className="titlebar-right">
        {note && (
          <div className="editor-meta" title="Word and character count">
            <span>{wordCount} words</span>
            <span>{charCount} chars</span>
          </div>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={15} strokeWidth={1.8} />
        </button>

        <div className="win-controls">
          <button
            type="button"
            className="win-btn"
            onClick={handleMinimize}
            title="Minimize"
            aria-label="Minimize window"
          >
            <Minus size={14} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className="win-btn"
            onClick={handleMaximize}
            title="Maximize"
            aria-label="Maximize window"
          >
            <Square size={11} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className="win-btn close"
            onClick={handleClose}
            title="Close"
            aria-label="Close window"
          >
            <X size={14} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </header>
  );
}
