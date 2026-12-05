import { invoke } from '@tauri-apps/api/core';
import type {
  AppConfig, ColorChange, HistoryEntry, LoadedFile,
  SavedFileResult, SharedColorGroup,
} from '../Types';

export interface RemoteVersion {
  version: string;
  releaseUrl?: string;
}

export const TauriCommands = {
  LoadFolder: (Path: string): Promise<LoadedFile[]> =>
    invoke('LoadFolder', { folderPath: Path }),

  ReadFileContent: (Filename: string): Promise<string> =>
    invoke('ReadFileContent', { filename: Filename }),

  ReloadFileFromDisk: (Filename: string): Promise<LoadedFile> =>
    invoke('ReloadFileFromDisk', { filename: Filename }),

  SaveFileColors: (Filename: string, Changes: ColorChange[]): Promise<SavedFileResult> =>
    invoke('SaveFileColors', { filename: Filename, changes: Changes }),

  SaveRawText: (Filename: string, Content: string): Promise<SavedFileResult> =>
    invoke('SaveRawText', { filename: Filename, content: Content }),

  GetFileMtime: (Filename: string): Promise<number> =>
    invoke('GetFileMtimeCmd', { filename: Filename }),

  ComputeSharedColors: (Threshold: number): Promise<SharedColorGroup[]> =>
    invoke('ComputeSharedColorsCmd', { threshold: Threshold }),

  ApplySharedColor: (OldRgb: number[], NewRgb: number[], Threshold: number): Promise<SavedFileResult[]> =>
    invoke('ApplySharedColorCmd', { oldRgb: OldRgb, newRgb: NewRgb, threshold: Threshold }),

  GetConfig: (): Promise<AppConfig> =>
    invoke('GetConfigCmd'),

  SaveConfig: (Config: AppConfig): Promise<void> =>
    invoke('SaveConfigCmd', { config: Config }),

  OpenFolderDialog: (): Promise<string | null> =>
    invoke('OpenFolderDialog'),

  OpenUrl: (Url: string): Promise<void> =>
    invoke('OpenUrl', { url: Url }),

  CheckForUpdates: (): Promise<RemoteVersion> =>
    invoke('CheckForUpdates'),

  GetColorlessFiles: (): Promise<string[]> =>
    invoke('GetColorlessFilesCmd'),

  OpenConfigFolder: (): Promise<void> =>
    invoke('OpenConfigFolder'),

  SaveHistory: (FolderPath: string, Entries: HistoryEntry[]): Promise<void> =>
    invoke('SaveHistoryCmd', { folderPath: FolderPath, entries: Entries }),

  LoadHistory: (FolderPath: string): Promise<HistoryEntry[]> =>
    invoke('LoadHistoryCmd', { folderPath: FolderPath }),
};
