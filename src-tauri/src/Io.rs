use crate::Errors::AppError;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

static TempCounter: AtomicU64 = AtomicU64::new(0);

pub fn ReadFile(PathValue: &str) -> Result<String, AppError> {
    fs::read_to_string(PathValue).map_err(|Error| {
        AppError::Other(format!(
            "Failed to read {}: {Error}",
            Path::new(PathValue).display()
        ))
    })
}

pub fn WriteFile(PathValue: &str, Content: &str) -> Result<(), AppError> {
    fs::write(PathValue, Content).map_err(|Error| {
        AppError::Other(format!(
            "Failed to write {}: {Error}",
            Path::new(PathValue).display()
        ))
    })
}

pub fn TempPathFor(PathValue: &Path) -> PathBuf {
    let FileName = PathValue
        .file_name()
        .map(|Name| Name.to_string_lossy().to_string())
        .unwrap_or_else(|| "file".to_string());
    let Nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|Duration| Duration.as_nanos())
        .unwrap_or(0);
    let Sequence = TempCounter.fetch_add(1, Ordering::Relaxed);
    PathValue.with_file_name(format!(
        ".{}.tmp-{}-{}-{}",
        FileName,
        std::process::id(),
        Nanos,
        Sequence
    ))
}

pub fn WriteFileAtomic(PathValue: &Path, Content: &str) -> Result<(), AppError> {
    if let Some(Parent) = PathValue.parent() {
        fs::create_dir_all(Parent)?;
    }
    let TempPath = TempPathFor(PathValue);
    fs::write(&TempPath, Content)?;
    match fs::rename(&TempPath, PathValue) {
        Ok(()) => Ok(()),
        Err(Error) => {
            let _ = fs::remove_file(&TempPath);
            Err(Error.into())
        }
    }
}

pub fn BackupPathFor(PathValue: &str) -> Result<PathBuf, AppError> {
    let Source = Path::new(PathValue);
    let Parent = Source.parent().ok_or_else(|| {
        AppError::InvalidInput(format!("No parent directory for {}", Source.display()))
    })?;
    let FileName = Source
        .file_name()
        .ok_or_else(|| AppError::InvalidInput(format!("No filename for {}", Source.display())))?;
    Ok(Parent
        .join("backup")
        .join(format!("{}.bak", FileName.to_string_lossy())))
}

pub fn BackupFile(PathValue: &str) -> Result<(), AppError> {
    let BackupPath = BackupPathFor(PathValue)?;
    if let Some(Parent) = BackupPath.parent() {
        fs::create_dir_all(Parent)?;
    }
    if !BackupPath.exists() {
        fs::copy(PathValue, &BackupPath)?;
    }
    Ok(())
}

pub fn GetFileMtime(PathValue: &str) -> u64 {
    fs::metadata(PathValue)
        .and_then(|Metadata| Metadata.modified())
        .map(|Time| {
            Time.duration_since(UNIX_EPOCH)
                .map(|Duration| Duration.as_secs())
                .unwrap_or(0)
        })
        .unwrap_or(0)
}
