pub fn ParseColorString(RawValue: &str) -> Vec<u8> {
    RawValue
        .trim()
        .trim_matches(|Character| Character == '[' || Character == ']')
        .split(|Character: char| {
            !(Character.is_ascii_digit()
                || Character == '.'
                || Character == '-'
                || Character == '+')
        })
        .filter(|Part| !Part.is_empty())
        .filter_map(|Part| Part.parse::<f64>().ok())
        .take(4)
        .map(|Value| Value.clamp(0.0, 255.0) as u8)
        .collect()
}

pub fn RgbToHex(RgbChannels: &[u8]) -> String {
    if RgbChannels.len() >= 3 {
        format!(
            "#{:02x}{:02x}{:02x}",
            RgbChannels[0], RgbChannels[1], RgbChannels[2]
        )
    } else {
        "#000000".to_string()
    }
}

pub fn ColorDistance(ColorA: &[u8], ColorB: &[u8]) -> f64 {
    if ColorA.len() < 3 || ColorB.len() < 3 {
        return f64::MAX;
    }
    let DeltaR = ColorA[0] as f64 - ColorB[0] as f64;
    let DeltaG = ColorA[1] as f64 - ColorB[1] as f64;
    let DeltaB = ColorA[2] as f64 - ColorB[2] as f64;
    (DeltaR * DeltaR + DeltaG * DeltaG + DeltaB * DeltaB).sqrt()
}

#[cfg(test)]
mod Tests {
    use super::*;

    #[test]
    fn ParsesIntegerDecimalAndNegativeChannels() {
        assert_eq!(ParseColorString("[255, 0, 128]"), vec![255, 0, 128]);
        assert_eq!(ParseColorString("[10.5, -2, 300]"), vec![10, 0, 255]);
        assert_eq!(ParseColorString("0.5, 1.0, 2"), vec![0, 1, 2]);
    }

    #[test]
    fn ParsesBlackAndClampsWithoutScaling() {
        assert_eq!(ParseColorString("[0, 0, 0, 255]"), vec![0, 0, 0, 255]);
        assert_eq!(ParseColorString("[-10, 999, 1]"), vec![0, 255, 1]);
    }

    #[test]
    fn ConvertsRgbToHex() {
        assert_eq!(RgbToHex(&[255, 16, 0]), "#ff1000");
        assert_eq!(RgbToHex(&[1, 2]), "#000000");
    }

    #[test]
    fn ComputesDistance() {
        assert_eq!(ColorDistance(&[0, 0, 0], &[0, 0, 0]), 0.0);
        assert_eq!(ColorDistance(&[0, 0, 0], &[3, 4, 0]), 5.0);
        assert_eq!(ColorDistance(&[1, 2], &[0, 0, 0]), f64::MAX);
    }
}
