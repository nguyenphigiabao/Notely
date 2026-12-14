export type ThemeMode = 'liquidly' | 'dark' | 'light';

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  /** File name on disk (e.g. "welcome.md") when persisted locally. */
  fileName?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  fontSize: number;
}
