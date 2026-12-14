mod notes;

use tauri::WebviewWindow;

/// Applies or clears native Windows Acrylic blur depending on the active theme.
/// In "liquidly" mode, Windows Acrylic renders a subtle frosted translucency over
/// windows behind Notely; "dark" and "light" clear vibrancy for solid backgrounds.
#[tauri::command]
fn set_window_theme(window: WebviewWindow, theme: String) -> Result<(), String> {
  #[cfg(target_os = "windows")]
  {
    use window_vibrancy::{apply_acrylic, clear_acrylic};
    let _ = clear_acrylic(&window);
    if theme == "liquidly" {
      apply_acrylic(&window, Some((24, 24, 26, 165)))
        .map_err(|e| format!("Failed to apply acrylic effect: {e}"))?;
    }
  }
  #[cfg(not(target_os = "windows"))]
  {
    let _ = (window, theme);
  }
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![
      set_window_theme,
      notes::get_notes_dir,
      notes::load_notes,
      notes::create_note,
      notes::save_note,
      notes::rename_note,
      notes::delete_note,
      notes::open_notes_folder,
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
