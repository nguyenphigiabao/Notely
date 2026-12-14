import { FolderOpen, Minus, Plus, X } from 'lucide-react';
import { openNotesFolder } from '../services/noteStorage';
import type { AppSettings, ThemeMode } from '../types/note';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  notesDir: string;
  onClose: () => void;
  onUpdateSettings: (next: Partial<AppSettings>) => void;
}

const THEME_OPTIONS: { id: ThemeMode; label: string }[] = [
  { id: 'liquidly', label: 'Liquidly' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

export function SettingsModal({
  isOpen,
  settings,
  notesDir,
  onClose,
  onUpdateSettings,
}: SettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="settings-title">Settings</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            title="Close"
            aria-label="Close settings"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="setting-group">
            <span className="setting-label">Appearance</span>
            <div className="theme-options">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`theme-card ${settings.theme === opt.id ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ theme: opt.id })}
                >
                  <span className={`theme-swatch ${opt.id}`} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="setting-note">
              Liquidly uses translucent blur over background windows; Dark and
              Light use solid backgrounds.
            </p>
          </div>

          <div className="setting-group">
            <div className="font-size-row">
              <span className="setting-label">Editor Font Size</span>
              <div className="font-size-controls">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() =>
                    onUpdateSettings({
                      fontSize: Math.max(12, settings.fontSize - 1),
                    })
                  }
                  disabled={settings.fontSize <= 12}
                  title="Decrease font size"
                  aria-label="Decrease font size"
                >
                  <Minus size={14} />
                </button>
                <span className="font-size-value">{settings.fontSize}px</span>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() =>
                    onUpdateSettings({
                      fontSize: Math.min(22, settings.fontSize + 1),
                    })
                  }
                  disabled={settings.fontSize >= 22}
                  title="Increase font size"
                  aria-label="Increase font size"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>

          <div className="setting-group">
            <span className="setting-label">Local Storage (.md)</span>
            <div className="font-size-row">
              <span
                className="setting-note"
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={notesDir}
              >
                {notesDir || 'Documents\\Notely'}
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void openNotesFolder()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
              >
                <FolderOpen size={14} />
                <span>Open</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
