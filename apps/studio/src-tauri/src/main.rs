//! Desktop entry point for Vis Anima.

// Hide the console window in release builds on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

/// Starts the app.
fn main() {
    vis_anima_lib::run()
}
