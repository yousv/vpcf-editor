use crate::Config::{AppConfig, ConfigDirPath, LoadConfig, SaveConfig};
use crate::Errors::AppError;
use crate::History::{LoadHistory, SaveHistory};
use crate::Io::{BackupFile, GetFileMtime, ReadFile, WriteFile};
use crate::Models::{ColorChange, FileData, LoadedFile, SavedFileResult, SharedColorGroup};
use crate::Parse::{FindVpcfFiles, ParseColorFields};
use crate::Replace::ApplyColorChangesToContent;
use crate::Shared::{ApplySharedColorToFiles, ComputeSharedColors};
use crate::State::{AppState, HistoryEntry, LockState, RefreshColorlessFiles, RemoteVersion};
use std::collections::HashMap;
use std::path::Path;
use std::time::Duration;
use tauri::State;

#[tauri::command]
pub fn LoadFolder(
    FolderPath: String,
    StateValue: State<'_, AppState>,
) -> Result<Vec<LoadedFile>, String> {
    let VpcfPaths = FindVpcfFiles(&FolderPath);
    if VpcfPaths.is_empty() {
        return Err(AppError::InvalidInput(
            "No .vpcf files found in the selected folder.".to_string(),
        )
        .into());
    }

    let mut FileMap: HashMap<String, FileData> = HashMap::new();
    let mut LoadedList: Vec<LoadedFile> = Vec::new();
    let mut ColorlessList: Vec<String> = Vec::new();
    let mut ReadErrors: Vec<String> = Vec::new();

    for AbsolutePath in &VpcfPaths {
        let RelativeName = Path::new(AbsolutePath)
            .strip_prefix(&FolderPath)
            .map(|Relative| Relative.to_string_lossy().replace('\\', "/"))
            .unwrap_or_else(|_| AbsolutePath.clone());

        let RawContent = match ReadFile(AbsolutePath) {
            Ok(Content) => Content,
            Err(Error) => {
                ReadErrors.push(format!("{}: {Error}", Path::new(AbsolutePath).display()));
                continue;
            }
        };

        let ParsedFields = ParseColorFields(&RawContent, &RelativeName);
        if ParsedFields.is_empty() {
            ColorlessList.push(RelativeName);
            continue;
        }

        LoadedList.push(LoadedFile {
            filename: RelativeName.clone(),
            abs_path: AbsolutePath.clone(),
            fields: ParsedFields.clone(),
        });

        FileMap.insert(
            RelativeName,
            FileData {
                abs_path: AbsolutePath.clone(),
                content: RawContent,
                fields: ParsedFields,
            },
        );
    }

    if !ReadErrors.is_empty() {
        return Err(AppError::InvalidInput(format!(
            "Failed to read {} file(s): {}",
            ReadErrors.len(),
            ReadErrors.join("; ")
        ))
        .into());
    }
    if FileMap.is_empty() {
        return Err(AppError::InvalidInput(
            "Found .vpcf files but none contain recognised color fields.".to_string(),
        )
        .into());
    }

    let ConfigForSave = {
        let mut MutInner = LockState(&StateValue)?;
        MutInner.files = FileMap;
        MutInner.config.folder_path = Some(FolderPath);
        MutInner.colorless_files = ColorlessList;
        MutInner.config.clone()
    };
    SaveConfig(&ConfigForSave)?;

    Ok(LoadedList)
}

#[tauri::command]
pub fn GetColorlessFilesCmd(StateValue: State<'_, AppState>) -> Result<Vec<String>, String> {
    let Inner = LockState(&StateValue)?;
    Ok(Inner.colorless_files.clone())
}

#[tauri::command]
pub fn ReadFileContent(
    Filename: String,
    StateValue: State<'_, AppState>,
) -> Result<String, String> {
    let Inner = LockState(&StateValue)?;
    Inner
        .files
        .get(&Filename)
        .map(|FileDataValue| FileDataValue.content.clone())
        .ok_or_else(|| AppError::NotFound(format!("File not found in state: {Filename}")).into())
}

#[tauri::command]
pub fn ReloadFileFromDisk(
    Filename: String,
    StateValue: State<'_, AppState>,
) -> Result<LoadedFile, String> {
    let AbsolutePath = {
        let Inner = LockState(&StateValue)?;
        Inner
            .files
            .get(&Filename)
            .map(|FileDataValue| FileDataValue.abs_path.clone())
            .ok_or_else(|| AppError::NotFound(format!("File not found: {Filename}")))?
    };

    let RefreshedContent = ReadFile(&AbsolutePath)?;
    let RefreshedFields = ParseColorFields(&RefreshedContent, &Filename);

    {
        let mut MutInner = LockState(&StateValue)?;
        if let Some(FileDataValue) = MutInner.files.get_mut(&Filename) {
            FileDataValue.content = RefreshedContent;
            FileDataValue.fields = RefreshedFields.clone();
        }
        RefreshColorlessFiles(&mut MutInner);
    }

    Ok(LoadedFile {
        filename: Filename,
        abs_path: AbsolutePath,
        fields: RefreshedFields,
    })
}

#[tauri::command]
pub fn SaveFileColors(
    Filename: String,
    Changes: Vec<ColorChange>,
    StateValue: State<'_, AppState>,
) -> Result<SavedFileResult, String> {
    let (AbsolutePath, Content, Fields) = {
        let Inner = LockState(&StateValue)?;
        let FileDataValue = Inner
            .files
            .get(&Filename)
            .ok_or_else(|| AppError::NotFound(format!("File not found: {Filename}")))?;
        (
            FileDataValue.abs_path.clone(),
            FileDataValue.content.clone(),
            FileDataValue.fields.clone(),
        )
    };

    let ChangesMap: HashMap<usize, Vec<u8>> = Changes
        .into_iter()
        .map(|Change| (Change.field_index, Change.new_rgb))
        .collect();
    let UpdatedContent = ApplyColorChangesToContent(&Content, &Fields, &ChangesMap)?;

    BackupFile(&AbsolutePath)?;
    WriteFile(&AbsolutePath, &UpdatedContent)?;

    let UpdatedFields = ParseColorFields(&UpdatedContent, &Filename);
    let Result = SavedFileResult {
        filename: Filename.clone(),
        fields: UpdatedFields.clone(),
    };

    {
        let mut MutInner = LockState(&StateValue)?;
        if let Some(FileDataValue) = MutInner.files.get_mut(&Filename) {
            FileDataValue.content = UpdatedContent;
            FileDataValue.fields = UpdatedFields;
        }
        RefreshColorlessFiles(&mut MutInner);
    }

    Ok(Result)
}

#[tauri::command]
pub fn SaveRawText(
    Filename: String,
    Content: String,
    StateValue: State<'_, AppState>,
) -> Result<SavedFileResult, String> {
    let AbsolutePath = {
        let Inner = LockState(&StateValue)?;
        Inner
            .files
            .get(&Filename)
            .map(|FileDataValue| FileDataValue.abs_path.clone())
            .ok_or_else(|| AppError::NotFound(format!("File not found: {Filename}")))?
    };

    BackupFile(&AbsolutePath)?;
    WriteFile(&AbsolutePath, &Content)?;

    let UpdatedFields = ParseColorFields(&Content, &Filename);
    let Result = SavedFileResult {
        filename: Filename.clone(),
        fields: UpdatedFields.clone(),
    };

    {
        let mut MutInner = LockState(&StateValue)?;
        if let Some(FileDataValue) = MutInner.files.get_mut(&Filename) {
            FileDataValue.content = Content;
            FileDataValue.fields = UpdatedFields;
        }
        RefreshColorlessFiles(&mut MutInner);
    }

    Ok(Result)
}

#[tauri::command]
pub fn GetFileMtimeCmd(Filename: String, StateValue: State<'_, AppState>) -> Result<u64, String> {
    let AbsolutePath = {
        let Inner = LockState(&StateValue)?;
        Inner
            .files
            .get(&Filename)
            .map(|FileDataValue| FileDataValue.abs_path.clone())
    };
    Ok(AbsolutePath.map_or(0, |PathValue| GetFileMtime(&PathValue)))
}

#[tauri::command]
pub fn ComputeSharedColorsCmd(
    Threshold: f64,
    StateValue: State<'_, AppState>,
) -> Result<Vec<SharedColorGroup>, String> {
    let AllFields: Vec<crate::Models::ColorField> = {
        let Inner = LockState(&StateValue)?;
        Inner
            .files
            .values()
            .flat_map(|FileDataValue| FileDataValue.fields.clone())
            .collect()
    };
    Ok(ComputeSharedColors(&AllFields, Threshold))
}

#[tauri::command]
pub fn ApplySharedColorCmd(
    OldRgb: Vec<u8>,
    NewRgb: Vec<u8>,
    Threshold: f64,
    StateValue: State<'_, AppState>,
) -> Result<Vec<SavedFileResult>, String> {
    let mut DetachedFiles = {
        let Inner = LockState(&StateValue)?;
        Inner.files.clone()
    };

    let Results = ApplySharedColorToFiles(&OldRgb, &NewRgb, Threshold, &mut DetachedFiles)?;

    {
        let mut MutInner = LockState(&StateValue)?;
        MutInner.files = DetachedFiles;
        RefreshColorlessFiles(&mut MutInner);
    }

    Ok(Results)
}

#[tauri::command]
pub fn GetConfigCmd(StateValue: State<'_, AppState>) -> Result<AppConfig, String> {
    let Inner = LockState(&StateValue)?;
    Ok(Inner.config.clone())
}

#[tauri::command]
pub fn SaveConfigCmd(Config: AppConfig, StateValue: State<'_, AppState>) -> Result<(), String> {
    {
        let mut MutInner = LockState(&StateValue)?;
        MutInner.config = Config.clone();
    }
    SaveConfig(&Config)?;
    Ok(())
}

#[tauri::command]
pub fn OpenFolderDialog(App: tauri::AppHandle) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::DialogExt;
    let ChosenFolder = App.dialog().file().blocking_pick_folder();
    Ok(ChosenFolder.map(|PathValue| PathValue.to_string()))
}

#[tauri::command]
pub fn OpenUrl(Url: String, App: tauri::AppHandle) -> Result<(), String> {
    let Scheme = Url
        .split_once(':')
        .map_or("", |(Prefix, _)| Prefix)
        .to_lowercase();
    if Scheme != "https" && Scheme != "http" {
        return Err(
            AppError::InvalidInput(format!("Blocked non-http URL scheme: {Scheme}")).into(),
        );
    }
    use tauri_plugin_opener::OpenerExt;
    App.opener()
        .open_url(Url, None::<&str>)
        .map_err(|Error| AppError::Other(Error.to_string()).into())
}

fn IsValidSemver(Version: &str) -> bool {
    let Trimmed = Version.trim().trim_start_matches('v');
    let Core = match Trimmed.split_once(['-', '+']) {
        Some((Head, _)) => Head,
        None => Trimmed,
    };
    let Parts: Vec<&str> = Core.split('.').collect();
    Parts.len() == 3
        && Parts
            .iter()
            .all(|Part| !Part.is_empty() && Part.bytes().all(|Byte| Byte.is_ascii_digit()))
}

#[tauri::command]
pub async fn CheckForUpdates() -> Result<RemoteVersion, String> {
    let Client = reqwest::Client::builder()
        .user_agent("vpcf-editor")
        .timeout(Duration::from_secs(10))
        .build()
        .map_err(|Error| AppError::Other(format!("Failed to build HTTP client: {Error}")))?;

    let mut Data: RemoteVersion = Client
        .get("https://api.github.com/repos/yousv/vpcf-editor/contents/version.json")
        .header("Accept", "application/vnd.github.raw+json")
        .send()
        .await
        .map_err(|Error| AppError::Other(format!("Failed to fetch latest version: {Error}")))?
        .error_for_status()
        .map_err(|Error| AppError::Other(format!("Update server returned an error: {Error}")))?
        .json()
        .await
        .map_err(|Error| AppError::Other(format!("Failed to parse latest version: {Error}")))?;

    Data.version = Data.version.trim().to_string();
    if !IsValidSemver(&Data.version) {
        return Err(AppError::Other(format!(
            "Invalid version string returned by update server: {}",
            Data.version
        ))
        .into());
    }
    Ok(Data)
}

#[tauri::command]
pub fn OpenConfigFolder(App: tauri::AppHandle) -> Result<(), String> {
    let Dir = ConfigDirPath();
    std::fs::create_dir_all(&Dir).map_err(AppError::Io)?;
    use tauri_plugin_opener::OpenerExt;
    App.opener()
        .open_path(Dir.to_string_lossy().to_string(), None::<&str>)
        .map_err(|Error| AppError::Other(Error.to_string()).into())
}

#[tauri::command]
pub fn SaveHistoryCmd(FolderPath: String, Entries: Vec<HistoryEntry>) -> Result<(), String> {
    Ok(SaveHistory(&FolderPath, &Entries)?)
}

#[tauri::command]
pub fn LoadHistoryCmd(FolderPath: String) -> Result<Vec<HistoryEntry>, String> {
    Ok(LoadHistory(&FolderPath)?)
}

pub fn InitialConfigOrReport() -> AppConfig {
    match LoadConfig() {
        Ok(Config) => Config,
        Err(Error) => {
            eprintln!("Failed to load config: {Error}");
            AppConfig::default()
        }
    }
}

#[cfg(test)]
mod Tests {
    use super::*;

    #[test]
    fn SemverValidationRequiresThreeNumericComponents() {
        assert!(IsValidSemver("0.9.5"));
        assert!(IsValidSemver("v1.2.3"));
        assert!(IsValidSemver("1.2.3-beta.1"));
        assert!(!IsValidSemver("1.2"));
        assert!(!IsValidSemver("1.2.x"));
        assert!(!IsValidSemver(""));
        assert!(!IsValidSemver("1..3"));
    }
}
