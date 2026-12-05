import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { useFilteredFiles } from '../Hooks/UseFilteredFiles';
import { UseEditorShortcuts } from '../Hooks/UseEditorShortcuts';
import { UseFileNavigation } from '../Hooks/UseFileNavigation';
import { UseLatest } from '../Hooks/UseLatest';
import { usePaletteSelection } from './PaletteSelectionContext';
import { Color, Font, Size, Space } from '../Theme';
import type { FileEditorState } from '../Types';
import { HexToRgb, NormalizeHex, ParseColorString, RgbToHex } from '../Utils/ColorUtils';
import { TauriCommands } from '../Utils/TauriCommands';
import { ColorRow } from './ColorRow';
import { EditorBottomBar } from './EditorBottomBar';
import { StaleFileDialog } from './StaleFileDialog';
import { EmptyState } from './Ui/EmptyState';
import { UnsavedBar } from './Ui/UnsavedBar';

const RgbChannelCount = 3;
const AlphaChannelCount = 4;
const AlphaIndex = 3;
const HeaderHeight = Size.HeaderHeight;
const RowGap = Space.Xs;
const NoFieldsPlaceholderHeight = Size.HeaderHeight * 2;
const BorderWidth = 1;
const ChannelMax = 255;

export function ColorEditorTab() {
  const SelectedFilename = useAppStore((State) => State.SelectedFilename);
  const FileEditorStates = useAppStore((State) => State.FileEditorStates);
  const FileMtimes = useAppStore((State) => State.FileMtimes);
  const Config = useAppStore((State) => State.Config);
  const UndoStacks = useAppStore((State) => State.UndoStacks);
  const RedoStacks = useAppStore((State) => State.RedoStacks);
  const SetPendingChange = useAppStore((State) => State.SetPendingChange);
  const ResetPendingChange = useAppStore((State) => State.ResetPendingChange);
  const PushToUndoStack = useAppStore((State) => State.PushToUndoStack);
  const UndoChange = useAppStore((State) => State.UndoChange);
  const RedoChange = useAppStore((State) => State.RedoChange);
  const NavigateFile = useAppStore((State) => State.NavigateFile);
  const UpdateFileFields = useAppStore((State) => State.UpdateFileFields);
  const AddHistoryEntry = useAppStore((State) => State.AddHistoryEntry);
  const PushToast = useAppStore((State) => State.PushToast);
  const SaveFile = useAppStore((State) => State.SaveFile);
  const SaveAllFiles = useAppStore((State) => State.SaveAllFiles);
  const { RegisterHandler } = usePaletteSelection();
  const FilteredFiles = useFilteredFiles();

  const [ActiveFieldIndex, SetActiveFieldIndex] = useState<number | null>(null);
  const [StaleFilenames, SetStaleFilenames] = useState<string[]>([]);
  const EditorState = SelectedFilename ? FileEditorStates[SelectedFilename] : undefined;
  const RowEditorState: FileEditorState = EditorState ?? { fields: [], pendingChanges: {}, originalColors: {} };
  const Fields = EditorState?.fields ?? [];
  const PendingCount = EditorState ? Object.keys(EditorState.pendingChanges).length : 0;
  const AllUnsavedFilenames = useMemo(
    () => Object.entries(FileEditorStates)
      .filter(([, StateValue]) => Object.keys(StateValue.pendingChanges).length > 0)
      .map(([Filename]) => Filename),
    [FileEditorStates]
  );
  const CurrentFileIndex = SelectedFilename
    ? FilteredFiles.findIndex((File) => File.filename === SelectedFilename)
    : -1;

  useEffect(() => { SetActiveFieldIndex(null); }, [SelectedFilename]);

  UseFileNavigation(NavigateFile);

  const ActiveFieldRef = UseLatest(ActiveFieldIndex);
  const EditorStateRef = UseLatest(EditorState);
  const FieldsRef = UseLatest(Fields);
  const SelectedFilenameRef = UseLatest(SelectedFilename);

  const ApplyPaletteColor = useCallback((Hex: string) => {
    const Filename = useAppStore.getState().SelectedFilename;
    if (!Filename) return;
    const CurrentFields = FieldsRef.current;
    if (CurrentFields.length === 0) return;
    const TargetIndex = ActiveFieldRef.current ?? 0;
    const Normalized = NormalizeHex(Hex);
    if (!Normalized) return;
    const Parsed = HexToRgb(Normalized);
    if (!Parsed) return;
    const OriginalRgb = EditorStateRef.current?.originalColors[TargetIndex]
      ?? ParseColorString(CurrentFields[TargetIndex]?.value ?? '');
    const WithAlpha = OriginalRgb.length === AlphaChannelCount
      ? [...Parsed.slice(0, RgbChannelCount), OriginalRgb[AlphaIndex] ?? ChannelMax]
      : Parsed.slice(0, RgbChannelCount);
    PushToUndoStack(Filename);
    if (WithAlpha.every((Channel, Index) => Channel === OriginalRgb[Index])) {
      ResetPendingChange(Filename, TargetIndex);
    } else {
      SetPendingChange(Filename, TargetIndex, WithAlpha);
    }
    AddHistoryEntry({
      action: 'edit',
      filename: Filename,
      fieldName: CurrentFields[TargetIndex]?.fieldName,
      newHex: Normalized.toUpperCase(),
      description: `Apply palette color ${Normalized.toUpperCase()} to ${CurrentFields[TargetIndex]?.fieldName ?? `field ${TargetIndex}`}`,
    });
    PushToast('info', `Applied ${Normalized.toUpperCase()} to ${CurrentFields[TargetIndex]?.fieldName ?? `field ${TargetIndex}`}`);
  }, [ActiveFieldRef, AddHistoryEntry, EditorStateRef, FieldsRef, PushToast, PushToUndoStack, ResetPendingChange, SetPendingChange]);

  useEffect(() => RegisterHandler(ApplyPaletteColor), [ApplyPaletteColor, RegisterHandler]);

  const HandleSave = useCallback(async () => {
    const Filename = SelectedFilenameRef.current;
    if (!Filename) return;
    try {
      const Outcome = await SaveFile(Filename);
      if (Outcome === 'stale') SetStaleFilenames([Filename]);
    } catch (ErrorValue) {
      PushToast('error', `Save failed: ${String(ErrorValue)}`);
    }
  }, [PushToast, SaveFile, SelectedFilenameRef]);

  const HandleSaveAll = useCallback(async () => {
    if (AllUnsavedFilenames.length === 0) return;
    try {
      const Stale: string[] = [];
      for (const Filename of AllUnsavedFilenames) {
        const DiskMtime = await TauriCommands.GetFileMtime(Filename);
        const KnownMtime = FileMtimes[Filename];
        if (KnownMtime !== undefined && DiskMtime !== 0 && KnownMtime !== DiskMtime) {
          Stale.push(Filename);
        }
      }
      if (Stale.length > 0) {
        SetStaleFilenames(Stale);
        return;
      }
      await SaveAllFiles();
    } catch (ErrorValue) {
      PushToast('error', `Save all failed: ${String(ErrorValue)}`);
    }
  }, [AllUnsavedFilenames, FileMtimes, PushToast, SaveAllFiles]);

  const HandleStaleConfirm = useCallback(async () => {
    if (StaleFilenames.length === 0) return;
    const Filenames = StaleFilenames;
    SetStaleFilenames([]);
    for (const Filename of Filenames) {
      try {
        await SaveFile(Filename, true);
      } catch (ErrorValue) {
        PushToast('error', `Could not overwrite ${Filename}: ${String(ErrorValue)}`);
      }
    }
  }, [PushToast, SaveFile, StaleFilenames]);

  const HandleStaleReload = useCallback(async () => {
    if (StaleFilenames.length === 0) return;
    const Filenames = StaleFilenames;
    SetStaleFilenames([]);
    for (const Filename of Filenames) {
      try {
        const Reloaded = await TauriCommands.ReloadFileFromDisk(Filename);
        UpdateFileFields(Reloaded.filename, Reloaded.fields);
        PushToast('info', `Reloaded ${Filename}`);
      } catch (ErrorValue) {
        PushToast('error', `Could not reload ${Filename}: ${String(ErrorValue)}`);
      }
    }
  }, [PushToast, StaleFilenames, UpdateFileFields]);

  const HandleUndo = useCallback(() => {
    if (SelectedFilenameRef.current) UndoChange(SelectedFilenameRef.current);
  }, [SelectedFilenameRef, UndoChange]);

  const HandleRedo = useCallback(() => {
    if (SelectedFilenameRef.current) RedoChange(SelectedFilenameRef.current);
  }, [RedoChange, SelectedFilenameRef]);

  UseEditorShortcuts({ OnSave: () => void HandleSave(), OnSaveAll: () => void HandleSaveAll(), OnUndo: HandleUndo, OnRedo: HandleRedo });

  const HandleRowChange = (FieldIndex: number) => (Rgb: number[]) => {
    const Filename = SelectedFilenameRef.current;
    if (!Filename) return;
    const StateValue = EditorStateRef.current;
    if (!StateValue) return;
    const Original = StateValue.originalColors[FieldIndex] ?? Rgb;
    if (Rgb.every((Channel, Index) => Channel === Original[Index])) ResetPendingChange(Filename, FieldIndex);
    else SetPendingChange(Filename, FieldIndex, Rgb);
  };

  const HandleRowCommit = (FieldIndex: number) => (Hex: string) => {
    const Filename = SelectedFilenameRef.current;
    if (!Filename) return;
    const StateValue = EditorStateRef.current;
    const Field = FieldsRef.current[FieldIndex];
    const OriginalHex = RgbToHex(StateValue?.originalColors[FieldIndex] ?? []);
    AddHistoryEntry({
      action: 'edit',
      filename: Filename,
      fieldName: Field?.fieldName,
      oldHex: OriginalHex,
      newHex: Hex.toUpperCase(),
      description: `Edit ${Field?.fieldName ?? `field ${FieldIndex}`} in ${Filename}`,
    });
    PushToast('info', `${Field?.fieldName ?? `field ${FieldIndex}`}: ${OriginalHex.toUpperCase()} → ${Hex.toUpperCase()}`);
  };

  const HandleRowBeforeEdit = () => {
    const Filename = SelectedFilenameRef.current;
    if (Filename) PushToUndoStack(Filename);
  };

  const HandleRowRevert = (FieldIndex: number) => () => {
    const Filename = SelectedFilenameRef.current;
    if (!Filename) return;
    const StateValue = EditorStateRef.current;
    const Field = FieldsRef.current[FieldIndex];
    const CurrentHex = RgbToHex(StateValue?.pendingChanges[FieldIndex]?.newRgb ?? StateValue?.originalColors[FieldIndex] ?? []);
    const OriginalHex = RgbToHex(StateValue?.originalColors[FieldIndex] ?? []);
    PushToUndoStack(Filename);
    ResetPendingChange(Filename, FieldIndex);
    PushToast('info', `Reverted ${Field?.fieldName ?? `field ${FieldIndex}`}`);
    AddHistoryEntry({
      action: 'revert',
      filename: Filename,
      fieldName: Field?.fieldName,
      oldHex: CurrentHex,
      newHex: OriginalHex,
      description: `Revert ${Field?.fieldName ?? `field ${FieldIndex}`} in ${Filename}`,
    });
  };

  if (!SelectedFilename) {
    return <EmptyState Message="Select a file from the sidebar" />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{
        padding: `0 ${Space.Xl}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: HeaderHeight,
        flexShrink: 0,
        borderBottom: `${BorderWidth}px solid ${Color.Border}`,
      }}>
        <span style={{
          fontSize: Font.SizeSm,
          fontFamily: Font.Mono,
          color: Color.Text,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          flex: 1,
        }}>
          {SelectedFilename}
        </span>
        {FilteredFiles.length > 1 && (
          <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint, flexShrink: 0 }}>
            {CurrentFileIndex === -1 ? '—' : CurrentFileIndex + 1} / {FilteredFiles.length}
          </span>
        )}
      </div>

      <UnsavedBar Count={PendingCount} Noun="change" />

      <div style={{ flex: 1, overflowY: 'auto', padding: `${Space.Sm}px ${Space.Md}px` }}>
        {Fields.length === 0 ? (
          <EmptyState Message="No color fields in this file" Height={NoFieldsPlaceholderHeight} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: RowGap }}>
            {Fields.map((Field, Index) => (
              <ColorRow
                key={`${Field.fieldName}-${Index}`}
                FieldIndex={Index}
                EditorState={RowEditorState}
                DisplayMode={Config.colorDisplayMode}
                IsActive={ActiveFieldIndex === Index}
                OnActivate={() => SetActiveFieldIndex((Current) => Current === Index ? null : Index)}
                OnBeforeEdit={HandleRowBeforeEdit}
                OnChange={HandleRowChange(Index)}
                OnCommit={HandleRowCommit(Index)}
                OnRevert={HandleRowRevert(Index)}
              />
            ))}
          </div>
        )}
      </div>

      <EditorBottomBar
        UnsavedCount={AllUnsavedFilenames.length}
        OnSave={() => void HandleSave()}
        OnSaveAll={() => void HandleSaveAll()}
        OnUndo={HandleUndo}
        OnRedo={HandleRedo}
        CanUndo={(UndoStacks[SelectedFilename] ?? []).length > 0}
        CanRedo={(RedoStacks[SelectedFilename] ?? []).length > 0}
      />

      {StaleFilenames.length > 0 && (
        <StaleFileDialog
          Filenames={StaleFilenames}
          OnOverwrite={() => void HandleStaleConfirm()}
          OnReload={() => void HandleStaleReload()}
          OnCancel={() => SetStaleFilenames([])}
        />
      )}
    </div>
  );
}
