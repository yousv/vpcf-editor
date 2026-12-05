import { create } from 'zustand';
import type {
  AppConfig, ColorField, FileEditorState, HistoryEntry, LoadedFile,
  PendingColorChange, SavedFileResult, TabName, Toast, ToastType,
} from '../Types';
import { ParseColorString } from '../Utils/ColorUtils';
import { Size } from '../Theme';
import { TauriCommands } from '../Utils/TauriCommands';

const MaxUndoDepth = 50;
const MaxHistoryEntries = 500;
const ToastLifetimeMilliseconds = 3800;

type Snapshot = Record<number, number[]>;
type SaveOutcome = 'saved' | 'stale' | 'no-changes' | 'error';

interface AppStore {
  Config: AppConfig;
  SetConfig: (Config: AppConfig) => void;
  PersistConfig: (Config: AppConfig) => Promise<void>;
  RestoreConfig: () => Promise<void>;

  LoadedFiles: LoadedFile[];
  SetLoadedFiles: (Files: LoadedFile[]) => void;
  ColorlessFiles: string[];
  RefreshColorlessFiles: () => Promise<void>;
  FileMtimes: Record<string, number>;

  SelectedFilename: string | null;
  SetSelectedFilename: (Filename: string | null) => void;
  NavigateFile: (Direction: 1 | -1) => void;
  NavigateToFileInEditor: (Filename: string) => void;

  FileEditorStates: Record<string, FileEditorState>;
  InitFileEditorState: (Filename: string, Fields: ColorField[]) => void;
  SetPendingChange: (Filename: string, FieldIndex: number, NewRgb: number[]) => void;
  ResetPendingChange: (Filename: string, FieldIndex: number) => void;
  ClearFilePendingChanges: (Filename: string) => void;
  UpdateFileFields: (Filename: string, Fields: ColorField[]) => void;
  ResetEditorState: () => void;

  UndoStacks: Record<string, Snapshot[]>;
  RedoStacks: Record<string, Snapshot[]>;
  PushToUndoStack: (Filename: string) => void;
  UndoChange: (Filename: string) => void;
  RedoChange: (Filename: string) => void;

  SharedPendingEdits: Record<string, import('../Types').SharedPendingEdit>;
  SetSharedPendingEdit: (Key: string, Edit: import('../Types').SharedPendingEdit) => void;
  ClearSharedPendingEdit: (Key: string) => void;
  ClearAllSharedPendingEdits: () => void;
  SharedUndoStack: Array<Record<string, import('../Types').SharedPendingEdit>>;
  SharedRedoStack: Array<Record<string, import('../Types').SharedPendingEdit>>;
  PushSharedUndo: () => void;
  UndoSharedEdit: () => void;
  RedoSharedEdit: () => void;

  HistoryEntries: HistoryEntry[];
  AddHistoryEntry: (Entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
  LoadHistory: (FolderPath: string) => Promise<void>;
  ClearHistory: () => void;

  ActiveTab: TabName;
  SetActiveTab: (Tab: TabName) => void;
  SidebarWidth: number;
  SetSidebarWidth: (Width: number) => void;
  FileSearchQuery: string;
  SetFileSearchQuery: (Query: string) => void;
  IsLoadingFolder: boolean;
  SetIsLoadingFolder: (IsLoading: boolean) => void;
  IsSettingsOpen: boolean;
  OpenSettings: () => void;
  CloseSettings: () => void;

  Toasts: Toast[];
  PushToast: (Type: ToastType, Message: string) => void;
  DismissToast: (Id: string) => void;

  OpenFolder: (Path: string) => Promise<void>;
  CloseFolder: () => Promise<void>;
  SaveFile: (Filename: string, ShouldAllowStale?: boolean) => Promise<SaveOutcome>;
  SaveAllFiles: () => Promise<void>;
  SaveRawText: (Filename: string, Content: string, ShouldAllowStale?: boolean) => Promise<SaveOutcome>;
}

function GenerateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function BuildOriginalColors(Fields: ColorField[]): Record<number, number[]> {
  const OriginalColors: Record<number, number[]> = {};
  Fields.forEach((Field, Index) => {
    OriginalColors[Index] = ParseColorString(Field.value);
  });
  return OriginalColors;
}

function BuildInitialEditorState(Fields: ColorField[]): FileEditorState {
  return { fields: Fields, pendingChanges: {}, originalColors: BuildOriginalColors(Fields) };
}

function BuildSnapshot(EditorState: FileEditorState): Snapshot {
  const SnapshotValue: Snapshot = {};
  EditorState.fields.forEach((_, Index) => {
    SnapshotValue[Index] = EditorState.pendingChanges[Index]?.newRgb
      ?? EditorState.originalColors[Index]
      ?? [];
  });
  return SnapshotValue;
}

function PendingFromSnapshot(SnapshotValue: Snapshot, EditorState: FileEditorState): Record<number, PendingColorChange> {
  const Pending: Record<number, PendingColorChange> = {};
  EditorState.fields.forEach((_, Index) => {
    const Target = SnapshotValue[Index] ?? EditorState.originalColors[Index];
    const Original = EditorState.originalColors[Index] ?? Target;
    if (Target && Original && !Target.every((Channel, Offset) => Channel === Original[Offset])) {
      Pending[Index] = { fieldIndex: Index, newRgb: Target, originalRgb: Original };
    }
  });
  return Pending;
}

function TrimStack<T>(Stack: T[]): T[] {
  return Stack.length >= MaxUndoDepth ? Stack.slice(1) : Stack;
}

let ConfigWriteQueue: Promise<void> = Promise.resolve();

export const useAppStore = create<AppStore>((SetState, GetState) => ({
  Config: { folderPath: null, palettes: [], colorMatchThreshold: 30, colorDisplayMode: 'hex' },
  SetConfig: (Config) => SetState({ Config }),
  PersistConfig: async (Config) => {
    SetState({ Config });
    ConfigWriteQueue = ConfigWriteQueue.then(async () => {
      try {
        await TauriCommands.SaveConfig(Config);
      } catch (ErrorValue) {
        GetState().PushToast('error', `Could not save settings: ${String(ErrorValue)}`);
      }
    });
    await ConfigWriteQueue;
  },
  RestoreConfig: async () => {
    try {
      const Config = await TauriCommands.GetConfig();
      SetState({ Config });
      if (Config.folderPath) await GetState().OpenFolder(Config.folderPath);
    } catch (ErrorValue) {
      GetState().PushToast('error', `Could not restore configuration: ${String(ErrorValue)}`);
    }
  },

  LoadedFiles: [],
  SetLoadedFiles: (Files) => SetState({ LoadedFiles: Files }),
  ColorlessFiles: [],
  RefreshColorlessFiles: async () => {
    try {
      SetState({ ColorlessFiles: await TauriCommands.GetColorlessFiles() });
    } catch (ErrorValue) {
      GetState().PushToast('error', `Could not refresh the colorless file list: ${String(ErrorValue)}`);
    }
  },
  FileMtimes: {},

  SelectedFilename: null,
  SetSelectedFilename: (Filename) => SetState({ SelectedFilename: Filename }),
  NavigateFile: (Direction) => {
    const State = GetState();
    const Query = State.FileSearchQuery.toLowerCase();
    const Filtered = State.LoadedFiles.filter((File) => File.filename.toLowerCase().includes(Query));
    if (Filtered.length === 0) return;
    const CurrentIndex = Filtered.findIndex((File) => File.filename === State.SelectedFilename);
    const NextIndex = CurrentIndex === -1
      ? (Direction === 1 ? 0 : Filtered.length - 1)
      : (CurrentIndex + Direction + Filtered.length) % Filtered.length;
    SetState({ SelectedFilename: Filtered[NextIndex].filename });
  },
  NavigateToFileInEditor: (Filename) => SetState({ SelectedFilename: Filename, ActiveTab: 'ColorEditor' }),

  FileEditorStates: {},
  InitFileEditorState: (Filename, Fields) => {
    const State = GetState();
    if (State.FileEditorStates[Filename]) return;
    SetState({
      FileEditorStates: {
        ...State.FileEditorStates,
        [Filename]: BuildInitialEditorState(Fields),
      },
    });
  },
  SetPendingChange: (Filename, FieldIndex, NewRgb) => {
    const State = GetState();
    const EditorState = State.FileEditorStates[Filename];
    if (!EditorState) return;
    const OriginalRgb = EditorState.originalColors[FieldIndex] ?? NewRgb;
    SetState({
      FileEditorStates: {
        ...State.FileEditorStates,
        [Filename]: {
          ...EditorState,
          pendingChanges: {
            ...EditorState.pendingChanges,
            [FieldIndex]: { fieldIndex: FieldIndex, newRgb: NewRgb, originalRgb: OriginalRgb },
          },
        },
      },
    });
  },
  ResetPendingChange: (Filename, FieldIndex) => {
    const State = GetState();
    const EditorState = State.FileEditorStates[Filename];
    if (!EditorState) return;
    const PendingChanges = { ...EditorState.pendingChanges };
    delete PendingChanges[FieldIndex];
    SetState({
      FileEditorStates: {
        ...State.FileEditorStates,
        [Filename]: { ...EditorState, pendingChanges: PendingChanges },
      },
    });
  },
  ClearFilePendingChanges: (Filename) => {
    const State = GetState();
    const EditorState = State.FileEditorStates[Filename];
    if (!EditorState) return;
    SetState({
      FileEditorStates: {
        ...State.FileEditorStates,
        [Filename]: { ...EditorState, pendingChanges: {}, originalColors: BuildOriginalColors(EditorState.fields) },
      },
    });
  },
  UpdateFileFields: (Filename, Fields) => {
    const State = GetState();
    const EditorState = State.FileEditorStates[Filename];
    const NextState: FileEditorState = EditorState
      ? { ...EditorState, fields: Fields, pendingChanges: {}, originalColors: BuildOriginalColors(Fields) }
      : BuildInitialEditorState(Fields);
    SetState({
      FileEditorStates: { ...State.FileEditorStates, [Filename]: NextState },
    });
  },
  ResetEditorState: () => SetState({
    FileEditorStates: {},
    UndoStacks: {},
    RedoStacks: {},
    SharedPendingEdits: {},
    SharedUndoStack: [],
    SharedRedoStack: [],
  }),

  UndoStacks: {},
  RedoStacks: {},
  PushToUndoStack: (Filename) => {
    const State = GetState();
    const EditorState = State.FileEditorStates[Filename];
    if (!EditorState) return;
    SetState({
      UndoStacks: {
        ...State.UndoStacks,
        [Filename]: [...TrimStack(State.UndoStacks[Filename] ?? []), BuildSnapshot(EditorState)],
      },
      RedoStacks: { ...State.RedoStacks, [Filename]: [] },
    });
  },
  UndoChange: (Filename) => {
    const State = GetState();
    const Stack = State.UndoStacks[Filename];
    const EditorState = State.FileEditorStates[Filename];
    if (!Stack || Stack.length === 0 || !EditorState) return;
    const PreviousSnapshot = Stack[Stack.length - 1];
    SetState({
      FileEditorStates: {
        ...State.FileEditorStates,
        [Filename]: { ...EditorState, pendingChanges: PendingFromSnapshot(PreviousSnapshot, EditorState) },
      },
      UndoStacks: { ...State.UndoStacks, [Filename]: Stack.slice(0, -1) },
      RedoStacks: {
        ...State.RedoStacks,
        [Filename]: [...TrimStack(State.RedoStacks[Filename] ?? []), BuildSnapshot(EditorState)],
      },
    });
    State.PushToast('info', 'Undo');
    State.AddHistoryEntry({ action: 'undo', filename: Filename, description: `Undo ${Filename}` });
  },
  RedoChange: (Filename) => {
    const State = GetState();
    const Stack = State.RedoStacks[Filename];
    const EditorState = State.FileEditorStates[Filename];
    if (!Stack || Stack.length === 0 || !EditorState) return;
    const NextSnapshot = Stack[Stack.length - 1];
    SetState({
      FileEditorStates: {
        ...State.FileEditorStates,
        [Filename]: { ...EditorState, pendingChanges: PendingFromSnapshot(NextSnapshot, EditorState) },
      },
      RedoStacks: { ...State.RedoStacks, [Filename]: Stack.slice(0, -1) },
      UndoStacks: {
        ...State.UndoStacks,
        [Filename]: [...TrimStack(State.UndoStacks[Filename] ?? []), BuildSnapshot(EditorState)],
      },
    });
    State.PushToast('info', 'Redo');
    State.AddHistoryEntry({ action: 'redo', filename: Filename, description: `Redo ${Filename}` });
  },

  SharedPendingEdits: {},
  SetSharedPendingEdit: (Key, Edit) => SetState((State) => ({
    SharedPendingEdits: { ...State.SharedPendingEdits, [Key]: Edit },
  })),
  ClearSharedPendingEdit: (Key) => SetState((State) => {
    const PendingEdits = { ...State.SharedPendingEdits };
    delete PendingEdits[Key];
    return { SharedPendingEdits: PendingEdits };
  }),
  ClearAllSharedPendingEdits: () => SetState({ SharedPendingEdits: {} }),
  SharedUndoStack: [],
  SharedRedoStack: [],
  PushSharedUndo: () => SetState((State) => ({
    SharedUndoStack: [...TrimStack(State.SharedUndoStack), { ...State.SharedPendingEdits }],
    SharedRedoStack: [],
  })),
  UndoSharedEdit: () => {
    const State = GetState();
    if (State.SharedUndoStack.length === 0) return;
    const Previous = State.SharedUndoStack[State.SharedUndoStack.length - 1];
    SetState({
      SharedPendingEdits: Previous,
      SharedUndoStack: State.SharedUndoStack.slice(0, -1),
      SharedRedoStack: [...TrimStack(State.SharedRedoStack), { ...State.SharedPendingEdits }],
    });
    State.PushToast('info', 'Undo');
    State.AddHistoryEntry({ action: 'undo', description: 'Undo shared color edit' });
  },
  RedoSharedEdit: () => {
    const State = GetState();
    if (State.SharedRedoStack.length === 0) return;
    const Next = State.SharedRedoStack[State.SharedRedoStack.length - 1];
    SetState({
      SharedPendingEdits: Next,
      SharedRedoStack: State.SharedRedoStack.slice(0, -1),
      SharedUndoStack: [...TrimStack(State.SharedUndoStack), { ...State.SharedPendingEdits }],
    });
    State.PushToast('info', 'Redo');
    State.AddHistoryEntry({ action: 'redo', description: 'Redo shared color edit' });
  },

  HistoryEntries: [],
  AddHistoryEntry: (Entry) => {
    const State = GetState();
    const NewEntry: HistoryEntry = { ...Entry, id: GenerateId(), timestamp: Date.now() };
    const Entries = [NewEntry, ...State.HistoryEntries].slice(0, MaxHistoryEntries);
    SetState({ HistoryEntries: Entries });
    if (State.Config.folderPath) {
      TauriCommands.SaveHistory(State.Config.folderPath, Entries).catch((ErrorValue) => {
        GetState().PushToast('error', `Could not save history: ${String(ErrorValue)}`);
      });
    }
  },
  LoadHistory: async (FolderPath) => {
    try {
      SetState({ HistoryEntries: await TauriCommands.LoadHistory(FolderPath) });
    } catch (ErrorValue) {
      SetState({ HistoryEntries: [] });
      GetState().PushToast('error', `Could not load history: ${String(ErrorValue)}`);
    }
  },
  ClearHistory: () => {
    const State = GetState();
    SetState({ HistoryEntries: [] });
    if (State.Config.folderPath) {
      TauriCommands.SaveHistory(State.Config.folderPath, []).catch((ErrorValue) => {
        GetState().PushToast('error', `Could not clear history: ${String(ErrorValue)}`);
      });
    }
  },

  ActiveTab: 'ColorEditor',
  SetActiveTab: (Tab) => SetState({ ActiveTab: Tab }),
  SidebarWidth: Size.SidebarDefaultWidth,
  SetSidebarWidth: (Width) => SetState({
    SidebarWidth: Math.max(Size.SidebarMinWidth, Math.min(Size.SidebarMaxWidth, Width)),
  }),
  FileSearchQuery: '',
  SetFileSearchQuery: (Query) => SetState({ FileSearchQuery: Query }),
  IsLoadingFolder: false,
  SetIsLoadingFolder: (IsLoading) => SetState({ IsLoadingFolder: IsLoading }),
  IsSettingsOpen: false,
  OpenSettings: () => SetState({ IsSettingsOpen: true }),
  CloseSettings: () => SetState({ IsSettingsOpen: false }),

  Toasts: [],
  PushToast: (Type, Message) => {
    const Id = GenerateId();
    SetState((State) => ({ Toasts: [...State.Toasts, { id: Id, type: Type, message: Message }] }));
    window.setTimeout(() => GetState().DismissToast(Id), ToastLifetimeMilliseconds);
  },
  DismissToast: (Id) => SetState((State) => ({
    Toasts: State.Toasts.filter((Toast) => Toast.id !== Id),
  })),

  OpenFolder: async (Path) => {
    const State = GetState();
    State.SetIsLoadingFolder(true);
    try {
      const Files = await TauriCommands.LoadFolder(Path);
      const ColorlessFiles = await TauriCommands.GetColorlessFiles();
      const Mtimes: Record<string, number> = {};
      const EditorStates: Record<string, FileEditorState> = {};
      await Promise.all(Files.map(async (File) => {
        EditorStates[File.filename] = BuildInitialEditorState(File.fields);
        Mtimes[File.filename] = await TauriCommands.GetFileMtime(File.filename);
      }));
      const NextConfig: AppConfig = { ...GetState().Config, folderPath: Path };
      SetState({
        LoadedFiles: Files,
        ColorlessFiles,
        FileMtimes: Mtimes,
        FileEditorStates: EditorStates,
        UndoStacks: {},
        RedoStacks: {},
        SharedPendingEdits: {},
        SharedUndoStack: [],
        SharedRedoStack: [],
        FileSearchQuery: '',
        SelectedFilename: Files[0]?.filename ?? null,
        Config: NextConfig,
      });
      await Promise.all([GetState().PersistConfig(NextConfig), GetState().LoadHistory(Path)]);
      State.PushToast('success', `Loaded ${Files.length} file${Files.length === 1 ? '' : 's'}`);
    } catch (ErrorValue) {
      State.PushToast('error', `Could not open folder: ${String(ErrorValue)}`);
    } finally {
      State.SetIsLoadingFolder(false);
    }
  },
  CloseFolder: async () => {
    const State = GetState();
    SetState({
      LoadedFiles: [],
      SelectedFilename: null,
      FileMtimes: {},
      FileSearchQuery: '',
      HistoryEntries: [],
      ColorlessFiles: [],
    });
    GetState().ResetEditorState();
    await GetState().PersistConfig({ ...State.Config, folderPath: null });
  },

  SaveFile: async (Filename, ShouldAllowStale = false) => {
    const State = GetState();
    const EditorState = State.FileEditorStates[Filename];
    if (!EditorState) return 'no-changes';
    const Changes = Object.values(EditorState.pendingChanges);
    if (Changes.length === 0) return 'no-changes';
    try {
      const DiskMtime = await TauriCommands.GetFileMtime(Filename);
      const KnownMtime = State.FileMtimes[Filename];
      if (!ShouldAllowStale && KnownMtime !== undefined && DiskMtime !== 0 && KnownMtime !== DiskMtime) {
        return 'stale';
      }
      const Result: SavedFileResult = await TauriCommands.SaveFileColors(Filename, Changes);
      GetState().UpdateFileFields(Filename, Result.fields);
      const UpdatedMtime = await TauriCommands.GetFileMtime(Filename);
      SetState((Current) => ({
        FileMtimes: { ...Current.FileMtimes, [Filename]: UpdatedMtime },
      }));
      GetState().AddHistoryEntry({ action: 'save', filename: Filename, description: `Saved ${Filename}` });
      await GetState().RefreshColorlessFiles();
      State.PushToast('success', `Saved ${Filename}`);
      return 'saved';
    } catch (ErrorValue) {
      State.PushToast('error', `Could not save ${Filename}: ${String(ErrorValue)}`);
      return 'error';
    }
  },
  SaveAllFiles: async () => {
    const Filenames = Object.entries(GetState().FileEditorStates)
      .filter(([, EditorState]) => Object.keys(EditorState.pendingChanges).length > 0)
      .map(([Filename]) => Filename);
    if (Filenames.length === 0) return;
    const Outcomes = await Promise.all(Filenames.map((Filename) => GetState().SaveFile(Filename)));
    const SavedCount = Outcomes.filter((Outcome) => Outcome === 'saved').length;
    if (SavedCount > 0) {
      GetState().AddHistoryEntry({ action: 'save_all', description: `Saved ${SavedCount} file${SavedCount === 1 ? '' : 's'}` });
    }
  },
  SaveRawText: async (Filename, Content, ShouldAllowStale = false) => {
    const State = GetState();
    try {
      const DiskMtime = await TauriCommands.GetFileMtime(Filename);
      const KnownMtime = State.FileMtimes[Filename];
      if (!ShouldAllowStale && KnownMtime !== undefined && DiskMtime !== 0 && KnownMtime !== DiskMtime) {
        return 'stale';
      }
      const Result = await TauriCommands.SaveRawText(Filename, Content);
      GetState().UpdateFileFields(Filename, Result.fields);
      const UpdatedMtime = await TauriCommands.GetFileMtime(Filename);
      SetState((Current) => ({
        FileMtimes: { ...Current.FileMtimes, [Filename]: UpdatedMtime },
      }));
      GetState().AddHistoryEntry({ action: 'save', filename: Filename, description: `Saved raw text in ${Filename}` });
      await GetState().RefreshColorlessFiles();
      State.PushToast('success', `Saved ${Filename}`);
      return 'saved';
    } catch (ErrorValue) {
      State.PushToast('error', `Could not save ${Filename}: ${String(ErrorValue)}`);
      return 'error';
    }
  },
}));
