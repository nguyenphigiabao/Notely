import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { EmptyState } from './components/EmptyState';
import { MarkdownEditor } from './components/MarkdownEditor';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TitleBar } from './components/TitleBar';
import {
  createNoteFile,
  deleteNoteFile,
  getNotesDir,
  loadNotes,
  loadSettings,
  renameNoteFile,
  saveNoteFile,
  saveSettings,
  setWindowTheme,
} from './services/noteStorage';
import type { AppSettings, Note, SaveStatus } from './types/note';
import { countWordsAndChars } from './utils/format';

const AUTOSAVE_DELAY_MS = 400;

export function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [notesDir, setNotesDir] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const pendingSaveRef = useRef<{ fileName: string; content: string; noteId: string } | null>(
    null,
  );

  // Apply theme attribute, persist settings, and sync Windows Acrylic vibrancy
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    saveSettings(settings);
    void setWindowTheme(settings.theme).catch((err) => {
      console.error('Failed to set window theme:', err);
    });
  }, [settings]);

  // Load notes from local Documents\Notely/*.md on startup
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [loaded, dir] = await Promise.all([loadNotes(), getNotesDir()]);
        if (!active) return;
        setNotes(loaded);
        setNotesDir(dir);
        setSelectedNoteId(loaded[0]?.id ?? null);
      } catch (err) {
        if (!active) return;
        setErrorBanner(
          err instanceof Error ? err.message : 'Failed to load notes from disk.',
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const flushPendingSave = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingSaveRef.current;
    if (!pending) return;
    pendingSaveRef.current = null;

    setSaveStatus('saving');
    try {
      const saved = await saveNoteFile(pending.fileName, pending.content);
      setNotes((prev) =>
        prev.map((n) =>
          n.id === pending.noteId
            ? { ...n, updatedAt: saved.updatedAt, fileName: saved.fileName }
            : n,
        ),
      );
      setSaveStatus('saved');
      setErrorBanner(null);
    } catch (err) {
      setSaveStatus('error');
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to save note to disk.',
      );
    }
  }, []);

  // Flush any pending save before window unloads
  useEffect(() => {
    const handleBeforeUnload = () => {
      void flushPendingSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [flushPendingSave]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q),
    );
  }, [notes, searchQuery]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId],
  );

  const { words, chars } = useMemo(
    () => countWordsAndChars(selectedNote?.content ?? ''),
    [selectedNote?.content],
  );

  const handleSelectNote = useCallback(
    (id: string) => {
      if (id === selectedNoteId) return;
      void flushPendingSave();
      setSelectedNoteId(id);
    },
    [selectedNoteId, flushPendingSave],
  );

  const handleCreateNote = useCallback(async () => {
    await flushPendingSave();
    try {
      const created = await createNoteFile(`Note ${notes.length + 1}`);
      setNotes((prev) => [created, ...prev]);
      setSelectedNoteId(created.id);
      setSaveStatus('saved');
      setErrorBanner(null);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to create new note.',
      );
    }
  }, [notes.length, flushPendingSave]);

  const handleUpdateContent = useCallback(
    (newContent: string) => {
      if (!selectedNote) return;
      const targetId = selectedNote.id;
      const targetFileName = selectedNote.fileName ?? `${selectedNote.title}.md`;

      setNotes((prev) =>
        prev.map((n) =>
          n.id === targetId
            ? { ...n, content: newContent, updatedAt: Date.now() }
            : n,
        ),
      );

      setSaveStatus('unsaved');
      pendingSaveRef.current = {
        fileName: targetFileName,
        content: newContent,
        noteId: targetId,
      };

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        void flushPendingSave();
      }, AUTOSAVE_DELAY_MS);
    },
    [selectedNote, flushPendingSave],
  );

  const handleRenameNote = useCallback(
    async (id: string, newTitle: string) => {
      await flushPendingSave();
      const target = notes.find((n) => n.id === id);
      if (!target) return;
      const oldFileName = target.fileName ?? `${target.title}.md`;

      try {
        const renamed = await renameNoteFile(oldFileName, newTitle);
        setNotes((prev) =>
          prev.map((n) =>
            n.id === id
              ? {
                  ...n,
                  id: renamed.id,
                  title: renamed.title,
                  fileName: renamed.fileName,
                  updatedAt: renamed.updatedAt,
                }
              : n,
          ),
        );
        if (selectedNoteId === id) {
          setSelectedNoteId(renamed.id);
        }
        setErrorBanner(null);
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Failed to rename note.',
        );
      }
    },
    [notes, selectedNoteId, flushPendingSave],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedNote) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (pendingSaveRef.current?.noteId === selectedNote.id) {
      pendingSaveRef.current = null;
    }

    const fileName = selectedNote.fileName ?? `${selectedNote.title}.md`;
    try {
      await deleteNoteFile(fileName);
      setNotes((prev) => {
        const remaining = prev.filter((n) => n.id !== selectedNote.id);
        setSelectedNoteId(remaining[0]?.id ?? null);
        return remaining;
      });
      setIsDeleteDialogOpen(false);
      setSaveStatus('saved');
      setErrorBanner(null);
    } catch (err) {
      setIsDeleteDialogOpen(false);
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to delete note.',
      );
    }
  }, [selectedNote]);

  const handleUpdateSettings = useCallback((next: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...next }));
  }, []);

  // Global keyboard shortcuts: Ctrl+N, Ctrl+F, Ctrl+S, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSettingsOpen) setIsSettingsOpen(false);
        if (isDeleteDialogOpen) setIsDeleteDialogOpen(false);
        return;
      }

      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (key === 'n') {
        e.preventDefault();
        void handleCreateNote();
      } else if (key === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (key === 's') {
        e.preventDefault();
        void flushPendingSave();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCreateNote, flushPendingSave, isSettingsOpen, isDeleteDialogOpen]);

  return (
    <div className="app-shell">
      <Sidebar
        notes={filteredNotes}
        selectedNoteId={selectedNoteId}
        searchQuery={searchQuery}
        searchInputRef={searchInputRef}
        onSelectNote={handleSelectNote}
        onCreateNote={() => void handleCreateNote()}
        onDeleteRequest={() => {
          if (selectedNoteId) setIsDeleteDialogOpen(true);
        }}
        onSearchChange={setSearchQuery}
      />

      <main className="main-area">
        <TitleBar
          note={selectedNote}
          wordCount={words}
          charCount={chars}
          saveStatus={saveStatus}
          onRenameNote={(id, title) => void handleRenameNote(id, title)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        {errorBanner && (
          <div className="error-banner" role="alert">
            <span>{errorBanner}</span>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {selectedNote ? (
          <MarkdownEditor
            noteId={selectedNote.id}
            content={selectedNote.content}
            fontSize={settings.fontSize}
            onChange={handleUpdateContent}
          />
        ) : (
          <EmptyState onCreateNote={() => void handleCreateNote()} />
        )}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        notesDir={notesDir}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
      />

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        title="Delete note"
        message={`Are you sure you want to delete "${selectedNote?.title.trim() || 'Untitled'}"? The .md file will be removed from disk.`}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setIsDeleteDialogOpen(false)}
      />
    </div>
  );
}

export default App;
