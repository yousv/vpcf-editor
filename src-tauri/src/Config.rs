use crate::Errors::AppError;
use crate::Io::WriteFileAtomic;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

const ConfigFileName: &str = "vpcf-editor-config.json";
const DefaultThresholdValue: f64 = 30.0;

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Default, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ColorDisplayMode {
    #[default]
    Hex,
    Rgb,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ColorPaletteConfig {
    pub id: String,
    pub name: String,
    pub colors: Vec<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    #[serde(default)]
    pub folder_path: Option<String>,
    #[serde(default)]
    pub palettes: Vec<ColorPaletteConfig>,
    #[serde(default = "DefaultThreshold")]
    pub color_match_threshold: f64,
    #[serde(default = "DefaultDisplayMode")]
    pub color_display_mode: ColorDisplayMode,
    #[serde(default, skip_serializing)]
    pub saved_colors: Vec<String>,
}

fn DefaultThreshold() -> f64 {
    DefaultThresholdValue
}

fn DefaultDisplayMode() -> ColorDisplayMode {
    ColorDisplayMode::Hex
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            folder_path: None,
            palettes: Vec::new(),
            color_match_threshold: DefaultThresholdValue,
            color_display_mode: DefaultDisplayMode(),
            saved_colors: Vec::new(),
        }
    }
}

pub fn ConfigDirPath() -> PathBuf {
    dirs::config_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("vpcf-editor")
}

pub fn ConfigFilePath() -> PathBuf {
    ConfigDirPath().join(ConfigFileName)
}

pub fn LoadConfigFromPath(ConfigPath: &Path) -> Result<AppConfig, AppError> {
    if !ConfigPath.exists() {
        return Ok(AppConfig::default());
    }
    let RawText = fs::read_to_string(ConfigPath)?;
    let mut Parsed: AppConfig = serde_json::from_str(&RawText)?;
    if Parsed.palettes.is_empty() && !Parsed.saved_colors.is_empty() {
        Parsed.palettes = vec![ColorPaletteConfig {
            id: "default".to_string(),
            name: "Default".to_string(),
            colors: Parsed.saved_colors.clone(),
        }];
        Parsed.saved_colors.clear();
        SaveConfigToPath(ConfigPath, &Parsed)?;
    }
    Ok(Parsed)
}

pub fn LoadConfig() -> Result<AppConfig, AppError> {
    LoadConfigFromPath(&ConfigFilePath())
}

pub fn SaveConfigToPath(ConfigPath: &Path, AppConfigValue: &AppConfig) -> Result<(), AppError> {
    if let Some(Parent) = ConfigPath.parent() {
        fs::create_dir_all(Parent)?;
    }
    let Serialized = serde_json::to_string_pretty(AppConfigValue)?;
    WriteFileAtomic(ConfigPath, &Serialized)
}

pub fn SaveConfig(AppConfigValue: &AppConfig) -> Result<(), AppError> {
    SaveConfigToPath(&ConfigFilePath(), AppConfigValue)
}

#[cfg(test)]
mod Tests {
    use super::*;
    use crate::Io::TempPathFor;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn UniqueDir(Label: &str) -> PathBuf {
        let Nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let Dir = std::env::temp_dir().join(format!(
            "vpcf-config-{Label}-{}-{Nanos}",
            std::process::id()
        ));
        fs::create_dir_all(&Dir).unwrap();
        Dir
    }

    #[test]
    fn DefaultsHaveOneSourceOfTruth() {
        let Config = AppConfig::default();
        assert_eq!(Config.color_match_threshold, DefaultThresholdValue);
        assert_eq!(Config.color_display_mode, ColorDisplayMode::Hex);
        assert!(Config.folder_path.is_none());
    }

    #[test]
    fn AtomicWriteRoundTripsAndLeavesNoTempFiles() {
        let Dir = UniqueDir("atomic");
        let Path = Dir.join("config.json");
        let Config = AppConfig {
            folder_path: Some("C:/Maps".to_string()),
            palettes: vec![ColorPaletteConfig {
                id: "p".to_string(),
                name: "Palette".to_string(),
                colors: vec!["#ff0000".to_string()],
            }],
            color_match_threshold: 12.5,
            color_display_mode: ColorDisplayMode::Rgb,
            saved_colors: Vec::new(),
        };
        SaveConfigToPath(&Path, &Config).unwrap();
        let Raw = fs::read_to_string(&Path).unwrap();
        assert!(Raw.contains("\n"));
        assert!(Raw.contains("\"colorDisplayMode\": \"rgb\""));
        assert!(!Raw.contains("savedColors"));
        let Loaded = LoadConfigFromPath(&Path).unwrap();
        assert_eq!(Loaded.color_match_threshold, 12.5);
        assert_eq!(Loaded.color_display_mode, ColorDisplayMode::Rgb);
        assert_eq!(Loaded.folder_path.as_deref(), Some("C:/Maps"));
        let Leftovers: Vec<_> = fs::read_dir(&Dir)
            .unwrap()
            .filter_map(|Entry| Entry.ok())
            .filter(|Entry| Entry.file_name().to_string_lossy().contains("tmp-"))
            .collect();
        assert!(Leftovers.is_empty());
        let Temp = TempPathFor(&Path);
        assert_ne!(Temp, Path);
        fs::remove_dir_all(&Dir).unwrap();
    }

    #[test]
    fn CorruptConfigIsReported() {
        let Dir = UniqueDir("corrupt");
        let Path = Dir.join("config.json");
        fs::write(&Path, "{ not json").unwrap();
        assert!(LoadConfigFromPath(&Path).is_err());
        fs::remove_dir_all(&Dir).unwrap();
    }

    #[test]
    fn LegacySavedColorsStillMigrate() {
        let Dir = UniqueDir("legacy");
        let Path = Dir.join("config.json");
        fs::write(&Path, r##"{"savedColors":["#123456"]}"##).unwrap();
        let Config = LoadConfigFromPath(&Path).unwrap();
        assert_eq!(Config.palettes.len(), 1);
        assert_eq!(Config.palettes[0].colors, vec!["#123456"]);
        fs::remove_dir_all(&Dir).unwrap();
    }
}
