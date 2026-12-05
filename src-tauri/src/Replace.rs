use crate::Errors::AppError;
use crate::Models::ColorField;
use std::collections::HashMap;

pub fn ReplaceNumbersInValue(Value: &str, NewValues: &[u8]) -> String {
    let Characters: Vec<char> = Value.chars().collect();
    let mut Result = String::with_capacity(Value.len() + 8);
    let mut Index = 0usize;
    let mut ValueIndex = 0usize;

    while Index < Characters.len() {
        let Character = Characters[Index];
        if Character.is_ascii_digit() || Character == '-' || Character == '+' || Character == '.' {
            let Start = Index;
            while Index < Characters.len() {
                let Current = Characters[Index];
                if Current.is_ascii_digit() || Current == '-' || Current == '+' || Current == '.' {
                    Index += 1;
                } else {
                    break;
                }
            }
            let Token: String = Characters[Start..Index].iter().collect();
            if Token.parse::<f64>().is_ok() {
                let DecimalPlaces = Token
                    .split_once('.')
                    .map_or(0, |(_, Fraction)| Fraction.len());
                if ValueIndex < NewValues.len() {
                    let NewValue = NewValues[ValueIndex];
                    if DecimalPlaces > 0 {
                        Result.push_str(&format!("{:.*}", DecimalPlaces, NewValue as f64));
                    } else {
                        Result.push_str(&NewValue.to_string());
                    }
                    ValueIndex += 1;
                } else {
                    Result.push_str(&Token);
                }
            } else {
                Result.push_str(&Token);
            }
        } else {
            Result.push(Character);
            Index += 1;
        }
    }
    Result
}

pub fn ApplyColorChangesToContent(
    Content: &str,
    Fields: &[ColorField],
    Changes: &HashMap<usize, Vec<u8>>,
) -> Result<String, AppError> {
    let mut Edits: Vec<(usize, usize, String)> = Vec::new();

    for (&Index, NewRgb) in Changes {
        let Field = Fields.get(Index).ok_or_else(|| {
            AppError::InvalidInput(format!(
                "Field index {} out of range for {} fields",
                Index,
                Fields.len()
            ))
        })?;
        if Field.field_type != "color" && Field.field_type != "gradient" {
            continue;
        }
        let Start = Field.start;
        let End = Field.end;
        if End < Start
            || End > Content.len()
            || !Content.is_char_boundary(Start)
            || !Content.is_char_boundary(End)
        {
            return Err(AppError::InvalidInput(format!(
                "Invalid byte span {}..{} for field {}",
                Start, End, Index
            )));
        }
        let Replacement = ReplaceNumbersInValue(&Content[Start..End], NewRgb);
        Edits.push((Start, End, Replacement));
    }

    Edits.sort_by_key(|Edit| std::cmp::Reverse(Edit.0));
    if Edits.windows(2).any(|Pair| Pair[1].1 > Pair[0].0) {
        return Err(AppError::InvalidInput(
            "Overlapping color field spans".to_string(),
        ));
    }

    let mut Updated = Content.to_string();
    for (Start, End, Replacement) in Edits {
        Updated.replace_range(Start..End, &Replacement);
    }
    Ok(Updated)
}

#[cfg(test)]
mod Tests {
    use super::*;
    use crate::Parse::ParseColorFields;

    fn Apply(Content: &str, Index: usize, Rgb: Vec<u8>) -> Result<String, AppError> {
        let Fields = ParseColorFields(Content, "test.vpcf");
        let Changes: HashMap<usize, Vec<u8>> = HashMap::from([(Index, Rgb)]);
        ApplyColorChangesToContent(Content, &Fields, &Changes)
    }

    #[test]
    fn ReplacesOnlyTheTargetDuplicateValue() {
        let Content = "m_Color1 = [255, 0, 0]\nm_Color1 = [255, 0, 0]\nm_Color1 = [255, 0, 0]";
        let Updated = Apply(Content, 1, vec![1, 2, 3]).unwrap();
        assert_eq!(Updated.matches("[1, 2, 3]").count(), 1);
        assert_eq!(Updated.matches("[255, 0, 0]").count(), 2);
        let UpdatedFields = ParseColorFields(&Updated, "x");
        let SecondField = &UpdatedFields[1];
        assert_eq!(&Updated[SecondField.start..SecondField.end], "[1, 2, 3]");
    }

    #[test]
    fn AppliesEditsFromHighestOffsetToLowest() {
        let Content = "m_Color1 = [1,1,1]\nm_Color2 = [2,2,2]\nm_ColorTint = [3,3,3]";
        let Fields = ParseColorFields(Content, "test.vpcf");
        let Changes: HashMap<usize, Vec<u8>> =
            HashMap::from([(0, vec![9, 9, 9]), (1, vec![8, 8, 8]), (2, vec![7, 7, 7])]);
        let Updated = ApplyColorChangesToContent(Content, &Fields, &Changes).unwrap();
        assert_eq!(
            Updated,
            "m_Color1 = [9,9,9]\nm_Color2 = [8,8,8]\nm_ColorTint = [7,7,7]"
        );
    }

    #[test]
    fn GradientStopColorChangesWithoutTouchingPosition() {
        let Content = "m_Gradient = { m_Stops = [ { m_flPosition = 0.25 m_Color = [10, 20, 30] }, { m_flPosition = 0.75 m_Color = [40, 50, 60] } ] }";
        let Updated = Apply(Content, 1, vec![1, 2, 3]).unwrap();
        assert!(Updated.contains("m_flPosition = 0.25 m_Color = [10, 20, 30]"));
        assert!(Updated.contains("m_flPosition = 0.75 m_Color = [1, 2, 3]"));
    }

    #[test]
    fn PreservesMultibyteTextByteForByte() {
        let Content = "// 🦊 café ☕\nm_ConstantColor = [255, 0, 0]\n// 日本語\n";
        let Updated = Apply(Content, 0, vec![7, 8, 9]).unwrap();
        assert!(Updated.starts_with("// 🦊 café ☕\n"));
        assert!(Updated.ends_with("// 日本語\n"));
        assert!(Updated.contains("[7, 8, 9]"));
    }

    #[test]
    fn PreservesDecimalTokenStyle() {
        assert_eq!(
            ReplaceNumbersInValue("[0.5, 1.0, 2]", &[10, 20, 30]),
            "[10.0, 20.0, 30]"
        );
        assert_eq!(ReplaceNumbersInValue("[-2, 3.25]", &[1, 2]), "[1, 2.00]");
        assert_eq!(ReplaceNumbersInValue("[1, 2, 3]", &[4]), "[4, 2, 3]");
    }

    #[test]
    fn RejectsInvalidFieldIndex() {
        let Content = "m_Color1 = [1,2,3]";
        let Fields = ParseColorFields(Content, "test.vpcf");
        let Changes: HashMap<usize, Vec<u8>> = HashMap::from([(99, vec![1, 2, 3])]);
        assert!(ApplyColorChangesToContent(Content, &Fields, &Changes).is_err());
    }
}
