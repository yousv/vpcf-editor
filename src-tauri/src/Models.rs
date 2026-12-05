use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ColorField {
    pub field_type: String,
    pub value: String,
    pub full_match: String,
    pub prefix: String,
    pub field_name: String,
    pub raw_name: String,
    pub filename: String,
    pub gradient_block_index: i32,
    pub stop_index: i32,
    pub stop_position: String,
    pub start: usize,
    pub end: usize,
    pub field_index: usize,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct LoadedFile {
    pub filename: String,
    pub abs_path: String,
    pub fields: Vec<ColorField>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct SharedColorGroup {
    pub hex: String,
    pub rgb: Vec<u8>,
    pub field_names: Vec<String>,
    pub files: Vec<String>,
    pub count: usize,
    pub total: usize,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ColorChange {
    pub field_index: usize,
    pub new_rgb: Vec<u8>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct SavedFileResult {
    pub filename: String,
    pub fields: Vec<ColorField>,
}

#[derive(Clone, Debug)]
pub struct FileData {
    pub abs_path: String,
    pub content: String,
    pub fields: Vec<ColorField>,
}
