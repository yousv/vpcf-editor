#![allow(non_snake_case)]
#![allow(non_upper_case_globals)]

mod ColorUtils;
mod Commands;
mod Config;
mod Errors;
mod History;
mod Io;
mod Models;
mod Parse;
mod Replace;
mod Shared;
mod State;

use std::collections::HashMap;
use std::sync::Mutex;
use Commands::{
    ApplySharedColorCmd, CheckForUpdates, ComputeSharedColorsCmd, GetColorlessFilesCmd,
    GetConfigCmd, GetFileMtimeCmd, LoadFolder, LoadHistoryCmd, OpenConfigFolder, OpenFolderDialog,
    OpenUrl, ReadFileContent, ReloadFileFromDisk, SaveConfigCmd, SaveFileColors, SaveHistoryCmd,
    SaveRawText,
};
use Config::AppConfig;
use State::{AppState, AppStateInner};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn Run() {
    let LoadedConfig: AppConfig = Commands::InitialConfigOrReport();
    let InitialState = AppStateInner {
        files: HashMap::new(),
        config: LoadedConfig,
        colorless_files: Vec::new(),
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(AppState(Mutex::new(InitialState)))
        .invoke_handler(tauri::generate_handler![
            LoadFolder,
            ReadFileContent,
            ReloadFileFromDisk,
            SaveFileColors,
            SaveRawText,
            GetFileMtimeCmd,
            ComputeSharedColorsCmd,
            ApplySharedColorCmd,
            GetConfigCmd,
            SaveConfigCmd,
            OpenFolderDialog,
            OpenUrl,
            CheckForUpdates,
            GetColorlessFilesCmd,
            OpenConfigFolder,
            SaveHistoryCmd,
            LoadHistoryCmd,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
