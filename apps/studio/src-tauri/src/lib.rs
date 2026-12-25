//! Native side of Vis Anima Studio: window setup and commands the web UI can call.

/// Returns the app version, so the UI can confirm the native side is reachable.
#[tauri::command]
fn app_version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

/// Builds and runs the Tauri application.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Native open and save dialogs. Paths the user picks become readable and writable.
        .plugin(tauri_plugin_dialog::init())
        // File reads and writes, limited to paths picked in a dialog.
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![app_version])
        .run(tauri::generate_context!())
        .expect("error while running Vis Anima Studio");
}
