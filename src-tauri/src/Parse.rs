use crate::Models::ColorField;
use once_cell::sync::Lazy;
use regex::Regex;
use std::collections::HashMap;
use walkdir::WalkDir;

const GradientPattern: &str = r"(?is)(m_Gradient\s*=\s*\{\s*m_Stops\s*=\s*\[\s*)((?:\{\s*m_flPosition\s*=\s*[-+]?[\d.]+\s*m_Color\s*=\s*\[\s*[-+\d.,\s]+\s*\]\s*\}\s*,?\s*)+)(\s*\]\s*\})";
const StopPattern: &str = r"(?is)(\{\s*m_flPosition\s*=\s*([-+]?[\d.]+)\s*m_Color\s*=\s*\[\s*([-+\d.,\s]+)\s*\]\s*\}\s*,?\s*)";
const ColorFieldPattern: &str = r"(?is)(\b(m_ConstantColor|m_ColorFade|m_Color1|m_Color2|m_ColorTint|m_TintColor|m_ColorMin|m_ColorMax|m_LiteralColor)\s*=\s*)(\[\s*[-+\d.,\s]+\s*\])";

static GradientRe: Lazy<Regex> =
    Lazy::new(|| Regex::new(GradientPattern).expect("valid static regex"));
static StopRe: Lazy<Regex> = Lazy::new(|| Regex::new(StopPattern).expect("valid static regex"));
static ColorFieldRe: Lazy<Regex> =
    Lazy::new(|| Regex::new(ColorFieldPattern).expect("valid static regex"));

static FieldDisplayNames: Lazy<HashMap<&'static str, &'static str>> = Lazy::new(|| {
    let mut Map = HashMap::new();
    Map.insert("m_ConstantColor", "Base Color");
    Map.insert("m_ColorFade", "Color Fade");
    Map.insert("m_Color1", "Color 1");
    Map.insert("m_Color2", "Color 2");
    Map.insert("m_ColorTint", "Color Tint");
    Map.insert("m_TintColor", "Tint Color");
    Map.insert("m_ColorMin", "Color Min");
    Map.insert("m_ColorMax", "Color Max");
    Map.insert("m_LiteralColor", "Literal Color");
    Map
});

pub fn FindVpcfFiles(Folder: &str) -> Vec<String> {
    WalkDir::new(Folder)
        .into_iter()
        .filter_map(|Entry| Entry.ok())
        .filter(|Entry| Entry.file_type().is_file())
        .filter(|Entry| {
            Entry
                .path()
                .extension()
                .is_some_and(|Extension| Extension.eq_ignore_ascii_case("vpcf"))
        })
        .map(|Entry| Entry.path().to_string_lossy().to_string())
        .collect()
}

pub fn ParseColorStringNums(RawValue: &str) -> Vec<u8> {
    RawValue
        .split(|Character: char| Character == ',' || Character.is_whitespace())
        .filter(|Part| !Part.is_empty())
        .take(4)
        .filter_map(|Part| Part.parse::<f64>().ok())
        .map(|Value| Value.clamp(0.0, 255.0) as u8)
        .collect()
}

pub fn ParseColorFields(Content: &str, Filename: &str) -> Vec<ColorField> {
    let mut Fields: Vec<ColorField> = Vec::new();
    let mut GradientBlockCounter: i32 = 0;

    for GradientCapture in GradientRe.captures_iter(Content) {
        GradientBlockCounter += 1;
        let StopsMatch = GradientCapture.get(2).expect("gradient stops group");
        let StopsAbsoluteStart = StopsMatch.start();

        let mut StopIndex: i32 = 0;
        for StopCapture in StopRe.captures_iter(StopsMatch.as_str()) {
            let FullStop = StopCapture
                .get(1)
                .map_or("", |Match| Match.as_str())
                .to_string();
            let StopPosition = StopCapture
                .get(2)
                .map_or("", |Match| Match.as_str())
                .to_string();
            let ColorSpan = StopCapture.get(3).expect("stop color group");

            if ParseColorStringNums(ColorSpan.as_str()).is_empty() {
                StopIndex += 1;
                continue;
            }

            Fields.push(ColorField {
                field_type: "gradient".to_string(),
                value: ColorSpan.as_str().to_string(),
                full_match: FullStop,
                prefix: String::new(),
                field_name: format!("Gradient {} Stop {}", GradientBlockCounter, StopIndex + 1),
                raw_name: String::new(),
                filename: Filename.to_string(),
                gradient_block_index: GradientBlockCounter,
                stop_index: StopIndex,
                stop_position: StopPosition,
                start: StopsAbsoluteStart + ColorSpan.start(),
                end: StopsAbsoluteStart + ColorSpan.end(),
                field_index: Fields.len(),
            });
            StopIndex += 1;
        }
    }

    let mut NameCounter: HashMap<String, u32> = HashMap::new();

    for Capture in ColorFieldRe.captures_iter(Content) {
        let Prefix = Capture
            .get(1)
            .map_or("", |Match| Match.as_str())
            .to_string();
        let RawName = Capture
            .get(2)
            .map_or("", |Match| Match.as_str())
            .to_string();
        let ValueSpan = Capture.get(3).expect("color value group");
        let ColorValue = ValueSpan.as_str().to_string();

        if ParseColorStringNums(&ColorValue).is_empty() {
            continue;
        }

        let DisplayName = FieldDisplayNames
            .get(RawName.as_str())
            .map(|Name| Name.to_string())
            .unwrap_or_else(|| {
                RawName
                    .replace("m_", "")
                    .replace('_', " ")
                    .split_whitespace()
                    .map(|Word| {
                        let mut Characters = Word.chars();
                        match Characters.next() {
                            None => String::new(),
                            Some(First) => {
                                First.to_uppercase().collect::<String>() + Characters.as_str()
                            }
                        }
                    })
                    .collect::<Vec<_>>()
                    .join(" ")
            });

        let Count = NameCounter.entry(RawName.clone()).or_insert(0);
        *Count += 1;

        Fields.push(ColorField {
            field_type: "color".to_string(),
            value: ColorValue,
            full_match: Capture
                .get(0)
                .map_or("", |Match| Match.as_str())
                .to_string(),
            prefix: Prefix,
            field_name: format!("{} {}", DisplayName, Count),
            raw_name: RawName,
            filename: Filename.to_string(),
            gradient_block_index: -1,
            stop_index: -1,
            stop_position: String::new(),
            start: ValueSpan.start(),
            end: ValueSpan.end(),
            field_index: Fields.len(),
        });
    }

    Fields
}

#[cfg(test)]
mod Tests {
    use super::*;

    #[test]
    fn AllPatternsCompile() {
        Regex::new(GradientPattern).expect("valid static regex");
        Regex::new(StopPattern).expect("valid static regex");
        Regex::new(ColorFieldPattern).expect("valid static regex");
    }

    #[test]
    fn RecordsExactByteOffsets() {
        let Content =
            "🦊 header\nm_ConstantColor = [255, 0, 0]\nother = [1,2,3]\nm_Color1 = [0, 128, 255]\n";
        let Fields = ParseColorFields(Content, "a.vpcf");
        assert_eq!(Fields.len(), 2);
        for Field in &Fields {
            assert_eq!(&Content[Field.start..Field.end], Field.value);
            assert!(Content.is_char_boundary(Field.start));
            assert!(Content.is_char_boundary(Field.end));
        }
        assert_eq!(Fields[0].value, "[255, 0, 0]");
        assert_eq!(Fields[1].value, "[0, 128, 255]");
    }

    #[test]
    fn DuplicateIdenticalValuesGetDistinctOffsets() {
        let Content = "m_Color1 = [255, 0, 0]\nm_Color1 = [255, 0, 0]\nm_Color1 = [255, 0, 0]";
        let Fields = ParseColorFields(Content, "a.vpcf");
        assert_eq!(Fields.len(), 3);
        let Starts: Vec<usize> = Fields.iter().map(|Field| Field.start).collect();
        assert_eq!(Starts.len(), 3);
        assert!(Starts.windows(2).all(|Pair| Pair[0] != Pair[1]));
        assert_eq!(Fields[0].field_name, "Color 1 1");
        assert_eq!(Fields[2].field_name, "Color 1 3");
    }

    #[test]
    fn ParsesGradientStopsAndPositions() {
        let Content = "m_Gradient = { m_Stops = [ { m_flPosition = 0 m_Color = [0.5, 1.0, -2] }, { m_flPosition = 0.75 m_Color = [255, 0, 0] } ] }";
        let Fields = ParseColorFields(Content, "a.vpcf");
        assert_eq!(Fields.len(), 2);
        assert_eq!(Fields[0].field_type, "gradient");
        assert_eq!(Fields[0].stop_position, "0");
        assert_eq!(Fields[0].stop_index, 0);
        assert_eq!(Fields[1].stop_position, "0.75");
        assert_eq!(Fields[1].stop_index, 1);
        assert_eq!(&Content[Fields[0].start..Fields[0].end], "0.5, 1.0, -2");
        assert!(!Content[Fields[0].start..Fields[0].end].contains("m_flPosition"));
    }

    #[test]
    fn KeepsBlackFields() {
        let Content = "m_ConstantColor = [0,0,0]\nm_Gradient = { m_Stops = [ { m_flPosition = 0.5 m_Color = [0, 0, 0] } ] }";
        let Fields = ParseColorFields(Content, "a.vpcf");
        assert_eq!(Fields.len(), 2);
        assert!(Fields.iter().any(|Field| Field.value == "[0,0,0]"));
        assert!(Fields.iter().any(|Field| Field.value == "0, 0, 0"));
        for Field in &Fields {
            assert_eq!(&Content[Field.start..Field.end], Field.value);
        }
    }

    #[test]
    fn ParsesDecimalsAndNegativesInStopValues() {
        assert_eq!(ParseColorStringNums("0.5, -2, 300"), vec![0, 0, 255]);
        assert_eq!(ParseColorStringNums("1.0 2.5 3.9"), vec![1, 2, 3]);
    }
}
