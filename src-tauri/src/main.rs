// Lazymc Studio for macOS and Linux: one window showing the offline copy of the web app
// (desktop/build/app, made by desktop/build.ps1 -WebOnly). Windows uses desktop/src instead.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Lazymc Studio");
}
