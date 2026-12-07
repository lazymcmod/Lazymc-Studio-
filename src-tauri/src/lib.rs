// Lazymc Studio for macOS, Linux and Android: one window showing the offline copy of the web app
// (desktop/build/app, made by desktop/build.ps1 -WebOnly). Windows uses desktop/src instead.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Lazymc Studio");
}
