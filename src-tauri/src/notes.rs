use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

const WELCOME_MARKDOWN: &str = r#"# Welcome to Notely

Notely is a minimal, fast **note-taking app** built for Windows using Markdown syntax.

You can create a new note with the top-left icon (or `Ctrl + N`), or delete one with the trash icon.

## Text formatting

This is **bold** text.
This is *italic* text.
This is `inline code`.

## Headings

# Heading 1
## Heading 2
### Heading 3

## Tasks & Lists

- [x] Offline Markdown files (`.md`) in Documents\Notely
- [x] Liquidly, Dark, and Light themes
- [ ] Start writing your own notes
"#;

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct NoteDto {
  pub id: String,
  pub title: String,
  pub content: String,
  pub created_at: u64,
  pub updated_at: u64,
  pub file_name: String,
}

fn resolve_notes_dir() -> Result<PathBuf, String> {
  let base = dirs::document_dir()
    .or_else(dirs::home_dir)
    .ok_or_else(|| "Could not determine user Documents directory.".to_string())?;
  let notes_dir = base.join("Notely");
  if !notes_dir.exists() {
    fs::create_dir_all(&notes_dir)
      .map_err(|e| format!("Failed to create notes directory: {e}"))?;
  }
  Ok(notes_dir)
}

fn sanitize_title(raw: &str) -> String {
  let invalid = ['\\', '/', ':', '*', '?', '"', '<', '>', '|'];
  let cleaned: String = raw
    .trim()
    .chars()
    .map(|c| if invalid.contains(&c) { '-' } else { c })
    .collect();
  let trimmed = cleaned.trim_matches(|c| c == '.' || c == ' ');
  if trimmed.is_empty() {
    "Untitled".to_string()
  } else {
    trimmed.to_string()
  }
}

fn unique_file_name(dir: &Path, desired_title: &str) -> String {
  let stem = sanitize_title(desired_title);
  let candidate = format!("{stem}.md");
  if !dir.join(&candidate).exists() {
    return candidate;
  }
  let mut idx = 2u32;
  loop {
    let numbered = format!("{stem} ({idx}).md");
    if !dir.join(&numbered).exists() {
      return numbered;
    }
    idx += 1;
  }
}

fn system_time_to_ms(time: std::io::Result<std::time::SystemTime>) -> u64 {
  time
    .ok()
    .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
    .map(|d| d.as_millis() as u64)
    .unwrap_or(0)
}

fn read_note_from_path(path: &Path) -> Result<NoteDto, String> {
  let file_name = path
    .file_name()
    .and_then(|n| n.to_str())
    .ok_or_else(|| "Invalid file name".to_string())?
    .to_string();

  let title = path
    .file_stem()
    .and_then(|s| s.to_str())
    .unwrap_or("Untitled")
    .to_string();

  let content =
    fs::read_to_string(path).map_err(|e| format!("Failed to read {file_name}: {e}"))?;
  let meta =
    fs::metadata(path).map_err(|e| format!("Failed to read metadata for {file_name}: {e}"))?;

  let updated_at = system_time_to_ms(meta.modified());
  let created_at = {
    let c = system_time_to_ms(meta.created());
    if c == 0 { updated_at } else { c }
  };

  Ok(NoteDto {
    id: file_name.clone(),
    title,
    content,
    created_at,
    updated_at,
    file_name,
  })
}

fn validate_safe_file_name(file_name: &str) -> Result<(), String> {
  if file_name.is_empty()
    || file_name.contains('/')
    || file_name.contains('\\')
    || file_name.contains("..")
    || !file_name.ends_with(".md")
  {
    return Err("Invalid note file name.".to_string());
  }
  Ok(())
}

#[tauri::command]
pub fn get_notes_dir() -> Result<String, String> {
  let dir = resolve_notes_dir()?;
  Ok(dir.to_string_lossy().to_string())
}

#[tauri::command]
pub fn load_notes() -> Result<Vec<NoteDto>, String> {
  let dir = resolve_notes_dir()?;
  let marker = dir.join(".notely-initialized");

  let entries = fs::read_dir(&dir).map_err(|e| format!("Failed to read notes directory: {e}"))?;
  let mut notes = Vec::new();

  for entry in entries {
    let entry = entry.map_err(|e| format!("Failed to read directory entry: {e}"))?;
    let path = entry.path();
    if path.is_file() && path.extension().and_then(|e| e.to_str()) == Some("md") {
      match read_note_from_path(&path) {
        Ok(note) => notes.push(note),
        Err(err) => log::warn!("{err}"),
      }
    }
  }

  // Seed Welcome.md only on first launch so deleting all notes later stays empty.
  if notes.is_empty() && !marker.exists() {
    let welcome_path = dir.join("Welcome.md");
    fs::write(&welcome_path, WELCOME_MARKDOWN)
      .map_err(|e| format!("Failed to create Welcome.md: {e}"))?;
    let _ = fs::write(&marker, "");
    if let Ok(welcome) = read_note_from_path(&welcome_path) {
      notes.push(welcome);
    }
  } else if !marker.exists() {
    let _ = fs::write(&marker, "");
  }

  notes.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
  Ok(notes)
}

#[tauri::command]
pub fn create_note(title: String) -> Result<NoteDto, String> {
  let dir = resolve_notes_dir()?;
  let file_name = unique_file_name(&dir, &title);
  let path = dir.join(&file_name);

  fs::write(&path, "").map_err(|e| format!("Failed to create note file: {e}"))?;
  read_note_from_path(&path)
}

#[tauri::command]
pub fn save_note(file_name: String, content: String) -> Result<NoteDto, String> {
  validate_safe_file_name(&file_name)?;
  let dir = resolve_notes_dir()?;
  let path = dir.join(&file_name);
  let tmp_path = dir.join(format!(".{file_name}.tmp"));

  fs::write(&tmp_path, content.as_bytes())
    .map_err(|e| format!("Failed to write temporary note file: {e}"))?;

  if let Err(err) = fs::rename(&tmp_path, &path) {
    let _ = fs::remove_file(&tmp_path);
    return Err(format!("Failed to save {file_name}: {err}"));
  }

  read_note_from_path(&path)
}

#[tauri::command]
pub fn rename_note(old_file_name: String, new_title: String) -> Result<NoteDto, String> {
  validate_safe_file_name(&old_file_name)?;
  let dir = resolve_notes_dir()?;
  let old_path = dir.join(&old_file_name);

  if !old_path.exists() {
    return Err(format!("Note {old_file_name} does not exist."));
  }

  let new_file_name = unique_file_name(&dir, &new_title);
  let new_path = dir.join(&new_file_name);

  if old_path != new_path {
    fs::rename(&old_path, &new_path)
      .map_err(|e| format!("Failed to rename {old_file_name}: {e}"))?;
  }

  read_note_from_path(&new_path)
}

#[tauri::command]
pub fn delete_note(file_name: String) -> Result<(), String> {
  validate_safe_file_name(&file_name)?;
  let dir = resolve_notes_dir()?;
  let path = dir.join(&file_name);
  if path.exists() {
    fs::remove_file(&path).map_err(|e| format!("Failed to delete {file_name}: {e}"))?;
  }
  Ok(())
}

#[tauri::command]
pub fn open_notes_folder() -> Result<(), String> {
  let dir = resolve_notes_dir()?;
  #[cfg(target_os = "windows")]
  {
    std::process::Command::new("explorer")
      .arg(&dir)
      .spawn()
      .map_err(|e| format!("Failed to open folder: {e}"))?;
  }
  #[cfg(not(target_os = "windows"))]
  {
    let _ = dir;
  }
  Ok(())
}
