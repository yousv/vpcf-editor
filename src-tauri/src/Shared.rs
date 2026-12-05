use crate::ColorUtils::{ColorDistance, ParseColorString, RgbToHex};
use crate::Errors::AppError;
use crate::Io::{BackupFile, TempPathFor, WriteFile, WriteFileAtomic};
use crate::Models::{ColorField, FileData, SavedFileResult, SharedColorGroup};
use crate::Parse::ParseColorFields;
use crate::Replace::ApplyColorChangesToContent;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::PathBuf;

struct GroupBuilder {
    Representative: Vec<u8>,
    Hex: String,
    FieldNames: HashSet<String>,
    Files: HashSet<String>,
    Total: usize,
    FirstKey: String,
}

pub fn ComputeSharedColors(AllFields: &[ColorField], Threshold: f64) -> Vec<SharedColorGroup> {
    let mut Ordered: Vec<&ColorField> = AllFields.iter().collect();
    Ordered.sort_by(|Left, Right| {
        (Left.filename.as_str(), Left.field_index)
            .cmp(&(Right.filename.as_str(), Right.field_index))
    });

    let mut Groups: Vec<GroupBuilder> = Vec::new();

    for Field in Ordered {
        let Rgb = ParseColorString(&Field.value);
        if Rgb.len() < 3 {
            continue;
        }

        let FieldKey = if Field.raw_name.is_empty() {
            Field.field_type.clone()
        } else {
            Field.raw_name.clone()
        };

        let ClosestIndex = Groups.iter().enumerate().min_by(|(_, Left), (_, Right)| {
            let LeftDistance = ColorDistance(&Rgb, &Left.Representative);
            let RightDistance = ColorDistance(&Rgb, &Right.Representative);
            LeftDistance.total_cmp(&RightDistance)
        });

        let MutAdded = if let Some((Index, Group)) = ClosestIndex {
            if ColorDistance(&Rgb, &Group.Representative) <= Threshold {
                Groups[Index].FieldNames.insert(FieldKey.clone());
                Groups[Index].Files.insert(Field.filename.clone());
                Groups[Index].Total += 1;
                true
            } else {
                false
            }
        } else {
            false
        };

        if !MutAdded {
            Groups.push(GroupBuilder {
                Representative: Rgb.clone(),
                Hex: RgbToHex(&Rgb),
                FieldNames: HashSet::from([FieldKey.clone()]),
                Files: HashSet::from([Field.filename.clone()]),
                Total: 1,
                FirstKey: FieldKey,
            });
        }
    }

    Groups.sort_by(|Left, Right| Left.FirstKey.cmp(&Right.FirstKey));

    Groups
        .into_iter()
        .map(|Group| {
            let mut MutFieldNames: Vec<String> = Group.FieldNames.into_iter().collect();
            MutFieldNames.sort();
            let mut MutFiles: Vec<String> = Group.Files.into_iter().collect();
            MutFiles.sort();
            let MutCount = MutFiles.len();
            SharedColorGroup {
                hex: Group.Hex,
                rgb: Group.Representative,
                field_names: MutFieldNames,
                files: MutFiles,
                count: MutCount,
                total: Group.Total,
            }
        })
        .collect()
}

struct PendingWrite {
    Filename: String,
    AbsPath: String,
    OriginalContent: String,
    NewContent: String,
    TempPath: PathBuf,
}

pub fn ApplySharedColorToFiles(
    OldRgb: &[u8],
    NewRgb: &[u8],
    Threshold: f64,
    Files: &mut HashMap<String, FileData>,
) -> Result<Vec<SavedFileResult>, AppError> {
    let mut Filenames: Vec<String> = Files.keys().cloned().collect();
    Filenames.sort();

    let mut Plan: Vec<PendingWrite> = Vec::new();

    for Filename in Filenames {
        let FileDataValue = Files
            .get(&Filename)
            .ok_or_else(|| AppError::NotFound(format!("File not found: {Filename}")))?;

        let MutMatching: Vec<usize> = FileDataValue
            .fields
            .iter()
            .enumerate()
            .filter(|(_, Field)| {
                ColorDistance(&ParseColorString(&Field.value), OldRgb) <= Threshold
            })
            .map(|(Index, _)| Index)
            .collect();

        for &Index in &MutMatching {
            if Index >= FileDataValue.fields.len() {
                return Err(AppError::InvalidInput(format!(
                    "Field index {} out of range for {}",
                    Index, Filename
                )));
            }
        }

        if MutMatching.is_empty() {
            continue;
        }

        let MutChanges: HashMap<usize, Vec<u8>> = MutMatching
            .iter()
            .map(|&Index| (Index, NewRgb.to_vec()))
            .collect();
        let MutNewContent =
            ApplyColorChangesToContent(&FileDataValue.content, &FileDataValue.fields, &MutChanges)?;

        Plan.push(PendingWrite {
            Filename,
            AbsPath: FileDataValue.abs_path.clone(),
            OriginalContent: FileDataValue.content.clone(),
            NewContent: MutNewContent,
            TempPath: TempPathFor(std::path::Path::new(&FileDataValue.abs_path)),
        });
    }

    if Plan.is_empty() {
        return Ok(Vec::new());
    }

    let mut WrittenTemps: Vec<PathBuf> = Vec::new();
    for Pending in &Plan {
        let Prepared = BackupFile(&Pending.AbsPath)
            .and_then(|_| WriteFile(&Pending.TempPath.to_string_lossy(), &Pending.NewContent));
        if let Err(Error) = Prepared {
            for Temp in &WrittenTemps {
                let _ = fs::remove_file(Temp);
            }
            let _ = fs::remove_file(&Pending.TempPath);
            return Err(Error);
        }
        WrittenTemps.push(Pending.TempPath.clone());
    }

    let mut Renamed: Vec<&PendingWrite> = Vec::new();
    for Pending in &Plan {
        if let Err(Error) = fs::rename(&Pending.TempPath, &Pending.AbsPath) {
            for Done in &Renamed {
                let _ = WriteFileAtomic(std::path::Path::new(&Done.AbsPath), &Done.OriginalContent);
            }
            for Temp in &WrittenTemps {
                let _ = fs::remove_file(Temp);
            }
            return Err(Error.into());
        }
        Renamed.push(Pending);
    }

    let mut Results: Vec<SavedFileResult> = Vec::new();
    for Pending in &Plan {
        let MutNewFields = ParseColorFields(&Pending.NewContent, &Pending.Filename);
        Results.push(SavedFileResult {
            filename: Pending.Filename.clone(),
            fields: MutNewFields.clone(),
        });
        if let Some(FileDataValue) = Files.get_mut(&Pending.Filename) {
            FileDataValue.content = Pending.NewContent.clone();
            FileDataValue.fields = MutNewFields;
        }
    }

    Ok(Results)
}

#[cfg(test)]
mod Tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn UniqueDir() -> PathBuf {
        let Nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let Dir = std::env::temp_dir().join(format!("vpcf-shared-{}-{Nanos}", std::process::id()));
        fs::create_dir_all(&Dir).unwrap();
        Dir
    }

    fn Field(Filename: &str, RawName: &str, Value: &str, FieldIndex: usize) -> ColorField {
        ColorField {
            field_type: "color".to_string(),
            value: Value.to_string(),
            full_match: format!("{} = {}", RawName, Value),
            prefix: format!("{} = ", RawName),
            field_name: RawName.to_string(),
            raw_name: RawName.to_string(),
            filename: Filename.to_string(),
            gradient_block_index: -1,
            stop_index: -1,
            stop_position: String::new(),
            start: 0,
            end: 0,
            field_index: FieldIndex,
        }
    }

    #[test]
    fn GroupingIsDeterministicAndKeepsBlack() {
        let First = vec![
            Field("b.vpcf", "m_Color1", "[255, 0, 0]", 0),
            Field("a.vpcf", "m_Color2", "[0, 0, 0]", 0),
            Field("a.vpcf", "m_Color1", "[254, 1, 0]", 1),
            Field("b.vpcf", "m_Color2", "[255, 0, 0]", 1),
        ];
        let Second = vec![
            First[3].clone(),
            First[2].clone(),
            First[1].clone(),
            First[0].clone(),
        ];
        let Left = ComputeSharedColors(&First, 10.0);
        let Right = ComputeSharedColors(&Second, 10.0);
        assert_eq!(Left.len(), Right.len());
        for (LeftGroup, RightGroup) in Left.iter().zip(Right.iter()) {
            assert_eq!(LeftGroup.hex, RightGroup.hex);
            assert_eq!(LeftGroup.field_names, RightGroup.field_names);
            assert_eq!(LeftGroup.files, RightGroup.files);
            assert_eq!(LeftGroup.total, RightGroup.total);
        }
        assert!(Left.iter().any(|Group| Group.hex == "#000000"));
    }

    #[test]
    fn AppliesToMultipleFilesWithBackups() {
        let Dir = UniqueDir();
        let FirstPath = Dir.join("a.vpcf");
        let SecondPath = Dir.join("b.vpcf");
        let FirstContent = "m_Color1 = [255, 0, 0]\nm_Gradient = { m_Stops = [ { m_flPosition = 0.5 m_Color = [255, 0, 0] } ] }";
        let SecondContent = "m_ConstantColor = [255, 0, 0]";
        fs::write(&FirstPath, FirstContent).unwrap();
        fs::write(&SecondPath, SecondContent).unwrap();

        let mut Files = HashMap::new();
        for (Name, Path, Content) in [
            ("a.vpcf", &FirstPath, FirstContent),
            ("b.vpcf", &SecondPath, SecondContent),
        ] {
            Files.insert(
                Name.to_string(),
                FileData {
                    abs_path: Path.to_string_lossy().to_string(),
                    content: Content.to_string(),
                    fields: ParseColorFields(Content, Name),
                },
            );
        }

        let Results = ApplySharedColorToFiles(&[255, 0, 0], &[0, 0, 255], 1.0, &mut Files).unwrap();
        assert_eq!(Results.len(), 2);
        let NewFirst = fs::read_to_string(&FirstPath).unwrap();
        assert!(NewFirst.contains("m_Color1 = [0, 0, 255]"));
        assert!(NewFirst.contains("m_flPosition = 0.5 m_Color = [0, 0, 255]"));
        let NewSecond = fs::read_to_string(&SecondPath).unwrap();
        assert!(NewSecond.contains("[0, 0, 255]"));
        assert!(Dir.join("backup").join("a.vpcf.bak").exists());
        assert!(Dir.join("backup").join("b.vpcf.bak").exists());
        fs::remove_dir_all(&Dir).unwrap();
    }
}
