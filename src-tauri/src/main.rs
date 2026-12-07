// Desktop entry point (macOS and Linux); Android starts the app through lib.rs.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    lazymc_studio_lib::run()
}
