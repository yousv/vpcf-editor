import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { useFilteredFiles } from '../Hooks/UseFilteredFiles';
import { UseEditorShortcuts } from '../Hooks/UseEditorShortcuts';
import { UseFileNavigation } from '../Hooks/UseFileNavigation';
import { UseLatest } from '../Hooks/UseLatest';
import { Color, Font, Size, Space } from '../Theme';
import { SubscribeRawTextExternalChange } from '../Utils/AppEvents';
import { TauriCommands } from '../Utils/TauriCommands';
import { BatchPanel } from './BatchPanel';
import { ConfirmDialog } from './ConfirmDialog';
import { FindReplaceBar } from './FindReplaceBar';
import { StaleFileDialog } from './StaleFileDialog';
import { Button } from './Ui/Button';
import { EmptyState } from './Ui/EmptyState';
import { SaveIcon } from './Ui/Icons';

const MaxUndoStackSize = 50;
const UndoStackTrimSize = MaxUndoStackSize - 1;
const BorderWidth = 1;
const HeaderMinHeight = Size.HeaderHeight - 1;
const EditorLineHeight = 1.7;
const EditorPaddingHorizontal = Space.Xl;
const EditorPaddingVertical = Space.Lg;
const SaveButtonWidth = 172;
const DirtyOutlineWidth = 2;

export function RawTextTab() {
  const SelectedFilename = useAppStore((State) => State.SelectedFilename);
  const SetSelectedFilename = useAppStore((State) => State.SetSelectedFilename);
  const SaveRawText = useAppStore((State) => State.SaveRawText);
  const UpdateFileFields = useAppStore((State) => State.UpdateFileFields);
  const PushToast = useAppStore((State) => State.PushToast);
  const NavigateFile = useAppStore((State) => State.NavigateFile);
  const FilteredFiles = useFilteredFiles();

  const [LoadedFilename, SetLoadedFilename] = useState<string | null>(null);
  const [Content, SetContent] = useState('');
  const [IsDirty, SetDirty] = useState(false);
  const [IsLoading, SetLoading] = useState(false);
  const [IsSaving, SetSaving] = useState(false);
  const [PendingFilename, SetPendingFilename] = useState<string | null>(null);
  const [StaleFilenames, SetStaleFilenames] = useState<string[]>([]);
  const [SwitchAfterStale, SetSwitchAfterStale] = useState(false);
  const UndoStack = useRef<string[]>([]);
  const RedoStack = useRef<string[]>([]);
  const ContentRef = UseLatest(Content);
  const IsDirtyRef = UseLatest(IsDirty);
  const LoadedFilenameRef = UseLatest(LoadedFilename);

  useEffect(() => () => { UndoStack.current = []; RedoStack.current = []; }, []);

  const LoadContent = useCallback(async (Filename: string) => {
    SetLoading(true);
    UndoStack.current = [];
    RedoStack.current = [];
    try {
      const Loaded = await TauriCommands.ReadFileContent(Filename);
      SetContent(Loaded);
      SetLoadedFilename(Filename);
      SetDirty(false);
      UndoStack.current = [Loaded];
    } catch (ErrorValue) {
      PushToast('error', `Could not load file content: ${String(ErrorValue)}`);
    } finally {
      SetLoading(false);
    }
  }, [PushToast]);

  useEffect(() => {
    if (!SelectedFilename) {
      SetContent('');
      SetLoadedFilename(null);
      SetDirty(false);
      return;
    }
    if (LoadedFilename === SelectedFilename) return;
    if (IsDirtyRef.current && LoadedFilenameRef.current !== null) {
      SetPendingFilename(SelectedFilename);
      SetSelectedFilename(LoadedFilenameRef.current);
      return;
    }
    void LoadContent(SelectedFilename);
  }, [IsDirtyRef, LoadContent, LoadedFilename, LoadedFilenameRef, SelectedFilename, SetSelectedFilename]);

  useEffect(() => SubscribeRawTextExternalChange((Detail) => {
    if (Detail.Filename !== LoadedFilenameRef.current) return;
    SetContent(Detail.Content);
    SetDirty(false);
    UndoStack.current = [Detail.Content];
    RedoStack.current = [];
  }), [LoadedFilenameRef]);

  const FinishPendingSwitch = () => {
    const NextFilename = PendingFilename;
    SetPendingFilename(null);
    SetSwitchAfterStale(false);
    if (NextFilename) SetSelectedFilename(NextFilename);
  };

  const HandleSave = useCallback(async () => {
    const Filename = LoadedFilenameRef.current;
    if (!Filename || !IsDirtyRef.current) return;
    SetSaving(true);
    try {
      const Outcome = await SaveRawText(Filename, ContentRef.current);
      if (Outcome === 'stale') {
        SetStaleFilenames([Filename]);
        SetSwitchAfterStale(PendingFilename !== null);
        return;
      }
      if (Outcome === 'saved') {
        SetDirty(false);
        if (PendingFilename) FinishPendingSwitch();
      }
    } catch (ErrorValue) {
      PushToast('error', `Save failed: ${String(ErrorValue)}`);
    } finally {
      SetSaving(false);
    }
  }, [ContentRef, IsDirtyRef, LoadedFilenameRef, PendingFilename, PushToast, SaveRawText, SetSelectedFilename]);

  const HandleStaleConfirm = useCallback(async () => {
    const Filename = StaleFilenames[0];
    if (!Filename) return;
    SetStaleFilenames([]);
    try {
      const Outcome = await SaveRawText(Filename, ContentRef.current, true);
      if (Outcome !== 'saved') return;
      SetDirty(false);
      if (SwitchAfterStale) FinishPendingSwitch();
    } catch (ErrorValue) {
      PushToast('error', `Could not overwrite ${Filename}: ${String(ErrorValue)}`);
    }
  }, [ContentRef, PendingFilename, PushToast, SaveRawText, SetSelectedFilename, StaleFilenames, SwitchAfterStale]);

  const HandleStaleReload = useCallback(async () => {
    const Filename = StaleFilenames[0];
    if (!Filename) return;
    SetStaleFilenames([]);
    try {
      const Reloaded = await TauriCommands.ReloadFileFromDisk(Filename);
      const Text = await TauriCommands.ReadFileContent(Filename);
      UpdateFileFields(Reloaded.filename, Reloaded.fields);
      SetContent(Text);
      SetDirty(false);
      UndoStack.current = [Text];
      RedoStack.current = [];
      PushToast('info', `Reloaded ${Filename}`);
      if (SwitchAfterStale) FinishPendingSwitch();
    } catch (ErrorValue) {
      PushToast('error', `Could not reload ${Filename}: ${String(ErrorValue)}`);
    }
  }, [PendingFilename, PushToast, SetSelectedFilename, StaleFilenames, SwitchAfterStale, UpdateFileFields]);

  const HandleUndo = useCallback(() => {
    if (UndoStack.current.length <= 1) return;
    const Previous = UndoStack.current[UndoStack.current.length - 2];
    RedoStack.current = [...RedoStack.current.slice(-UndoStackTrimSize), ContentRef.current];
    UndoStack.current = UndoStack.current.slice(0, -1);
    SetContent(Previous);
    SetDirty(true);
  }, [ContentRef]);

  const HandleRedo = useCallback(() => {
    if (RedoStack.current.length === 0) return;
    const Next = RedoStack.current[RedoStack.current.length - 1];
    UndoStack.current = [...UndoStack.current.slice(-UndoStackTrimSize), ContentRef.current];
    RedoStack.current = RedoStack.current.slice(0, -1);
    SetContent(Next);
    SetDirty(true);
  }, [ContentRef]);

  const HandleTextChange = (Value: string) => {
    UndoStack.current = [...UndoStack.current.slice(-UndoStackTrimSize), ContentRef.current];
    RedoStack.current = [];
    SetContent(Value);
    SetDirty(true);
  };

  UseFileNavigation(NavigateFile);

  UseEditorShortcuts({
    OnSave: () => void HandleSave(),
    OnSaveAll: () => void HandleSave(),
    OnUndo: HandleUndo,
    OnRedo: HandleRedo,
  });

  const HandleDiscardSwitch = () => {
    SetDirty(false);
    FinishPendingSwitch();
  };

  const CurrentIndex = FilteredFiles.findIndex((File) => File.filename === SelectedFilename);
  const TotalCount = FilteredFiles.length;

  if (!SelectedFilename) {
    return <EmptyState Message="Select a file from the sidebar" />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{
        padding: `${Space.Sm}px ${Space.Xl}px`,
        display: 'flex',
        alignItems: 'center',
        gap: Space.Md,
        flexShrink: 0,
        borderBottom: `${BorderWidth}px solid ${Color.Border}`,
        minHeight: HeaderMinHeight,
      }}>
        <FindReplaceBar Content={Content} OnContentChange={HandleTextChange} />
        <BatchPanel />
        {TotalCount > 1 && (
          <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint, flexShrink: 0 }}>
            {CurrentIndex === -1 ? '—' : CurrentIndex + 1} / {TotalCount}
          </span>
        )}
      </div>

      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        {IsLoading ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: Color.TextMuted,
            fontSize: Font.SizeMd,
          }}>
            Loading…
          </div>
        ) : (
          <textarea
            data-raw-editor="true"
            aria-label="Raw file content"
            value={Content}
            onChange={(Event) => HandleTextChange(Event.target.value)}
            spellCheck={false}
            style={{
              width: '100%',
              height: '100%',
              padding: `${EditorPaddingVertical}px ${EditorPaddingHorizontal}px`,
              background: Color.Background,
              border: 'none',
              color: Color.Text,
              fontFamily: Font.Mono,
              fontSize: Font.SizeSm,
              lineHeight: EditorLineHeight,
              overflowY: 'auto',
              outline: IsDirty ? `${DirtyOutlineWidth}px solid ${Color.Unsaved}` : 'none',
              outlineOffset: -DirtyOutlineWidth,
              resize: 'none',
            }}
          />
        )}
      </div>

      <div style={{
        flexShrink: 0,
        background: Color.Surface,
        borderTop: `${BorderWidth}px solid ${Color.Border}`,
        padding: `0 ${Space.Xl}px`,
        display: 'flex',
        alignItems: 'center',
        gap: Space.Md,
        height: Size.BottomBarHeight,
      }}>
        <Button
          Children={<><SaveIcon Size={Size.SwatchOverlay} /> {IsSaving ? 'Saving…' : 'Save  (Ctrl+S)'}</>}
          Variant="primary"
          Height={Size.ButtonMd}
          Width={SaveButtonWidth}
          OnClick={() => void HandleSave()}
          IsDisabled={!IsDirty || IsSaving}
        />
        <span style={{ fontSize: Font.SizeSm, color: Color.TextFaint }}>
          {IsDirty ? 'Unsaved changes' : 'No unsaved changes'}
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint, fontFamily: Font.Mono }}>{SelectedFilename}</span>
      </div>

      {StaleFilenames.length > 0 && (
        <StaleFileDialog
          Filenames={StaleFilenames}
          OnOverwrite={() => void HandleStaleConfirm()}
          OnReload={() => void HandleStaleReload()}
          OnCancel={() => { SetStaleFilenames([]); SetSwitchAfterStale(false); }}
        />
      )}

      {StaleFilenames.length === 0 && PendingFilename && (
        <ConfirmDialog
          Title="Unsaved changes"
          Message={`${LoadedFilename ?? 'This file'} has unsaved changes. Save before switching to ${PendingFilename}?`}
          ConfirmLabel="Save and switch"
          AlternativeLabel="Discard"
          Tone="warning"
          OnConfirm={() => void HandleSave()}
          OnAlternative={HandleDiscardSwitch}
          OnCancel={() => SetPendingFilename(null)}
        />
      )}
    </div>
  );
}
