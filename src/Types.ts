export type TabName = 'ColorEditor' | 'SharedColors' | 'RawText';
export type ToastType = 'success' | 'error' | 'warning' | 'info';
export type ColorDisplayMode = 'hex' | 'rgb';

export interface ColorField {
  fieldType: string;
  value: string;
  fullMatch: string;
  prefix: string;
  fieldName: string;
  rawName: string;
  filename: string;
  gradientBlockIndex: number;
  stopIndex: number;
  stopPosition: string;
  start: number;
  end: number;
  fieldIndex: number;
}

export interface LoadedFile {
  filename: string;
  absPath: string;
  fields: ColorField[];
}

export interface ColorChange {
  fieldIndex: number;
  newRgb: number[];
}

export interface SavedFileResult {
  filename: string;
  fields: ColorField[];
}

export interface SharedColorGroup {
  hex: string;
  rgb: number[];
  fieldNames: string[];
  files: string[];
  count: number;
  total: number;
}

export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
}

export interface AppConfig {
  folderPath: string | null;
  palettes: ColorPalette[];
  colorMatchThreshold: number;
  colorDisplayMode: ColorDisplayMode;
}

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

export interface PendingColorChange {
  fieldIndex: number;
  newRgb: number[];
  originalRgb: number[];
}

export interface FileEditorState {
  fields: ColorField[];
  pendingChanges: Record<number, PendingColorChange>;
  originalColors: Record<number, number[]>;
}

export type HistoryAction =
  | 'edit' | 'revert' | 'save' | 'save_all'
  | 'apply_shared' | 'undo' | 'redo';

export interface HistoryEntry {
  id: string;
  timestamp: number;
  action: HistoryAction;
  filename?: string;
  fieldName?: string;
  oldHex?: string;
  newHex?: string;
  description: string;
}

export interface SharedPendingEdit {
  newHex: string;
  oldRgb: number[];
}
