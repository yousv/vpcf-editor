use crate::Config::AppConfig;
use crate::Errors::AppError;
use crate::Models::FileData;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Mutex, MutexGuard};
use tauri::State;

pub struct AppStateInner {
    pub files: HashMap<String, FileData>,
    pub config: AppConfig,
    pub colorless_files: Vec<String>,
}

pub struct AppState(pub Mutex<AppStateInner>);

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct RemoteVersion {
    pub version: String,
    pub release_url: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct HistoryEntry {
    pub id: String,
    pub timestamp: u64,
    pub action: String,
    pub filename: Option<String>,
    pub field_name: Option<String>,
    pub old_hex: Option<String>,
    pub new_hex: Option<String>,
    pub description: String,
}

pub fn LockState<'a>(
    StateValue: &'a State<'a, AppState>,
) -> Result<MutexGuard<'a, AppStateInner>, AppError> {
    StateValue
        .0
        .lock()
        .map_err(|Error| AppError::Other(format!("State lock poisoned: {Error}")))
}

pub fn RefreshColorlessFiles(Inner: &mut AppStateInner) {
    let mut Colorless: Vec<String> = Inner
        .colorless_files
        .iter()
        .filter(|Name| !Inner.files.contains_key(*Name))
        .cloned()
        .collect();

    for (Name, FileDataValue) in &Inner.files {
        if FileDataValue.fields.is_empty() && !Colorless.contains(Name) {
            Colorless.push(Name.clone());
        }
    }

    Colorless.sort();
    Inner.colorless_files = Colorless;
}
