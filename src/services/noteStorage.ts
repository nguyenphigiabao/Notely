import { invoke } from '@tauri-apps/api/core';
import type { AppSettings, Note } from '../types/note';

const SETTINGS_KEY = 'notely.settings.v1';

export function isTauriEnv(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function getNotesDir(): Promise<string> {
  if (!isTauriEnv()) return 'Browser preview (localStorage)';
  return invoke<string>('get_notes_dir');
}

export async function loadNotes(): Promise<Note[]> {
  if (!isTauriEnv()) return [];
  return invoke<Note[]>('load_notes');
}

export async function createNoteFile(title: string): Promise<Note> {
  if (!isTauriEnv()) {
    const now = Date.now();
    return {
      id: crypto.randomUUID(),
      title,
      content: '',
      createdAt: now,
      updatedAt: now,
      fileName: `${title}.md`,
    };
  }
  return invoke<Note>('create_note', { title });
}

export async function saveNoteFile(fileName: string, content: string): Promise<Note> {
  if (!isTauriEnv()) {
    const now = Date.now();
    return {
      id: fileName,
      title: fileName.replace(/\.md$/i, ''),
      content,
      createdAt: now,
      updatedAt: now,
      fileName,
    };
  }
  return invoke<Note>('save_note', { fileName, content });
}

export async function renameNoteFile(oldFileName: string, newTitle: string): Promise<Note> {
  if (!isTauriEnv()) {
    const now = Date.now();
    return {
      id: `${newTitle}.md`,
      title: newTitle,
      content: '',
      createdAt: now,
      updatedAt: now,
      fileName: `${newTitle}.md`,
    };
  }
  return invoke<Note>('rename_note', { oldFileName, newTitle });
}

export async function deleteNoteFile(fileName: string): Promise<void> {
  if (!isTauriEnv()) return;
  return invoke<void>('delete_note', { fileName });
}

export async function openNotesFolder(): Promise<void> {
  if (!isTauriEnv()) return;
  return invoke<void>('open_notes_folder');
}

export async function setWindowTheme(theme: AppSettings['theme']): Promise<void> {
  if (!isTauriEnv()) return;
  return invoke<void>('set_window_theme', { theme });
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { theme: 'dark', fontSize: 15 };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const theme =
      parsed.theme === 'liquidly' || parsed.theme === 'dark' || parsed.theme === 'light'
        ? parsed.theme
        : 'dark';
    const fontSize =
      typeof parsed.fontSize === 'number' && parsed.fontSize >= 12 && parsed.fontSize <= 22
        ? parsed.fontSize
        : 15;
    return { theme, fontSize };
  } catch {
    return { theme: 'dark', fontSize: 15 };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors for settings
  }
}
