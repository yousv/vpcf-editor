use crate::Config::ConfigDirPath;
use crate::Errors::AppError;
use crate::Io::WriteFileAtomic;
use crate::State::HistoryEntry;
use std::fs;
use std::path::{Path, PathBuf};

pub fn NormalizeFolderPath(FolderPath: &str) -> String {
    FolderPath
        .replace('\\', "/")
        .trim()
        .trim_end_matches('/')
        .to_string()
}

pub fn Fnv1a64(Text: &str) -> u64 {
    let mut Hash: u64 = 0xcbf29ce484222325;
    for Byte in Text.as_bytes() {
        Hash ^= *Byte as u64;
        Hash = Hash.wrapping_mul(0x100000001b3);
    }
    Hash
}

pub fn HistoryFileName(FolderPath: &str) -> String {
    format!("{:016x}.json", Fnv1a64(&NormalizeFolderPath(FolderPath)))
}

pub fn HistoryFilePath(FolderPath: &str) -> PathBuf {
    ConfigDirPath()
        .join("history")
        .join(HistoryFileName(FolderPath))
}

pub fn SaveHistoryToPath(Path: &Path, Entries: &[HistoryEntry]) -> Result<(), AppError> {
    let Serialized = serde_json::to_string_pretty(Entries)?;
    WriteFileAtomic(Path, &Serialized)
}

pub fn LoadHistoryFromPath(Path: &Path) -> Result<Vec<HistoryEntry>, AppError> {
    if !Path.exists() {
        return Ok(Vec::new());
    }
    let RawText = fs::read_to_string(Path)?;
    Ok(serde_json::from_str(&RawText)?)
}

pub fn SaveHistory(FolderPath: &str, Entries: &[HistoryEntry]) -> Result<(), AppError> {
    SaveHistoryToPath(&HistoryFilePath(FolderPath), Entries)
}

pub fn LoadHistory(FolderPath: &str) -> Result<Vec<HistoryEntry>, AppError> {
    LoadHistoryFromPath(&HistoryFilePath(FolderPath))
}

#[cfg(test)]
mod Tests {
    use super::*;
    use crate::State::HistoryEntry;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn UniqueDir() -> PathBuf {
        let Nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let Dir = std::env::temp_dir().join(format!("vpcf-history-{}-{Nanos}", std::process::id()));
        fs::create_dir_all(&Dir).unwrap();
        Dir
    }

    fn Entry() -> HistoryEntry {
        HistoryEntry {
            id: "1".to_string(),
            timestamp: 123,
            action: "edit".to_string(),
            filename: Some("a.vpcf".to_string()),
            field_name: Some("Base Color".to_string()),
            old_hex: Some("#000000".to_string()),
            new_hex: Some("#ffffff".to_string()),
            description: "changed".to_string(),
        }
    }

    #[test]
    fn HistoryNamesAreStableAndCollisionFree() {
        assert_eq!(HistoryFileName(""), HistoryFileName(""));
        assert_eq!(
            HistoryFileName("C:\\Maps\\a"),
            HistoryFileName("C:/Maps/a/")
        );
        assert_ne!(HistoryFileName("C:/Maps/a"), HistoryFileName("C:/Maps/b"));
        assert_ne!(HistoryFileName("Density/Δ"), HistoryFileName("Density/δ"));
        assert_eq!(HistoryFileName("D:/maps/日本語").len(), 21);
    }

    #[test]
    fn AtomicHistoryWriteRoundTrips() {
        let Dir = UniqueDir();
        let Path = Dir.join("history.json");
        assert!(LoadHistoryFromPath(&Path).unwrap().is_empty());
        SaveHistoryToPath(&Path, &[Entry()]).unwrap();
        let Loaded = LoadHistoryFromPath(&Path).unwrap();
        assert_eq!(Loaded.len(), 1);
        assert_eq!(Loaded[0].description, "changed");
        let Leftovers: Vec<_> = fs::read_dir(&Dir)
            .unwrap()
            .filter_map(|Item| Item.ok())
            .filter(|Item| Item.file_name().to_string_lossy().contains("tmp-"))
            .collect();
        assert!(Leftovers.is_empty());
        fs::write(&Path, "broken").unwrap();
        assert!(LoadHistoryFromPath(&Path).is_err());
        fs::remove_dir_all(&Dir).unwrap();
    }
}
