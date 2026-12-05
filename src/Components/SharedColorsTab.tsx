import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { useSharedColors } from '../Hooks/UseSharedColors';
import { UseEditorShortcuts } from '../Hooks/UseEditorShortcuts';
import { UseLatest } from '../Hooks/UseLatest';
import { usePaletteSelection } from './PaletteSelectionContext';
import { SharedColorDebounceMilliseconds } from '../Constants';
import { Color, Font, Size, Space } from '../Theme';
import type { SavedFileResult, SharedColorGroup, SharedPendingEdit } from '../Types';
import { HexToRgb, NormalizeHex } from '../Utils/ColorUtils';
import { TauriCommands } from '../Utils/TauriCommands';
import { EditorBottomBar } from './EditorBottomBar';
import { SharedColorCard } from './SharedColorCard';
import { EmptyState } from './Ui/EmptyState';
import { UnsavedBar } from './Ui/UnsavedBar';

interface PendingEditEntry {
  Key: string;
  Edit: SharedPendingEdit;
}

const ThresholdMin = 5;
const ThresholdMax = 120;
const ThresholdStep = 1;
const ThresholdDebounceMilliseconds = SharedColorDebounceMilliseconds;
const BorderWidth = 1;
const SliderGap = Space.Sm + Space.Xs;
const LabelGap = Space.Sm;
const ThresholdValueFontSize = Font.SizeSm;
const EmptyStateHeight = Size.HeaderHeight * 2;

function GroupKey(Group: SharedColorGroup, Index: number): string {
  return `${Group.hex}-${Index}`;
}

export function SharedColorsTab() {
  const Config = useAppStore((State) => State.Config);
  const PersistConfig = useAppStore((State) => State.PersistConfig);
  const UpdateFileFields = useAppStore((State) => State.UpdateFileFields);
  const AddHistoryEntry = useAppStore((State) => State.AddHistoryEntry);
  const PushToast = useAppStore((State) => State.PushToast);
  const NavigateToFileInEditor = useAppStore((State) => State.NavigateToFileInEditor);
  const SharedPendingEdits = useAppStore((State) => State.SharedPendingEdits);
  const SetSharedPendingEdit = useAppStore((State) => State.SetSharedPendingEdit);
  const ClearSharedPendingEdit = useAppStore((State) => State.ClearSharedPendingEdit);
  const ClearAllSharedPendingEdits = useAppStore((State) => State.ClearAllSharedPendingEdits);
  const SharedUndoStack = useAppStore((State) => State.SharedUndoStack);
  const SharedRedoStack = useAppStore((State) => State.SharedRedoStack);
  const PushSharedUndo = useAppStore((State) => State.PushSharedUndo);
  const UndoSharedEdit = useAppStore((State) => State.UndoSharedEdit);
  const RedoSharedEdit = useAppStore((State) => State.RedoSharedEdit);
  const LoadedFileCount = useAppStore((State) => State.LoadedFiles.length);
  const { Groups, Refresh } = useSharedColors();
  const { RegisterHandler } = usePaletteSelection();

  const [ActiveGroupIndex, SetActiveGroupIndex] = useState<number | null>(null);
  const [LocalThreshold, SetLocalThreshold] = useState(Config.colorMatchThreshold);
  const [IsApplyingAll, SetApplyingAll] = useState(false);
  const ThresholdTimer = useRef<number | null>(null);

  useEffect(() => { SetLocalThreshold(Config.colorMatchThreshold); }, [Config.colorMatchThreshold]);
  useEffect(() => () => {
    if (ThresholdTimer.current !== null) window.clearTimeout(ThresholdTimer.current);
  }, []);

  const ActiveGroupRef = UseLatest(ActiveGroupIndex);
  const GroupsRef = UseLatest(Groups);
  const PendingCount = Object.keys(SharedPendingEdits).length;
  const PendingEntries = useMemo<PendingEditEntry[]>(
    () => Object.entries(SharedPendingEdits).map(([Key, Edit]) => ({ Key, Edit })),
    [SharedPendingEdits]
  );

  const HandleThresholdChange = (Value: number) => {
    SetLocalThreshold(Value);
    if (ThresholdTimer.current !== null) window.clearTimeout(ThresholdTimer.current);
    ThresholdTimer.current = window.setTimeout(() => {
      ThresholdTimer.current = null;
      void (async () => {
        try {
          await PersistConfig({ ...Config, colorMatchThreshold: Value });
          Refresh();
        } catch (ErrorValue) {
          PushToast('error', `Could not save threshold: ${String(ErrorValue)}`);
        }
      })();
    }, ThresholdDebounceMilliseconds);
  };

  const RecordAppliedResults = useCallback((Results: SavedFileResult[], Describe: (Filename: string) => string) => {
    Results.forEach((Result) => {
      UpdateFileFields(Result.filename, Result.fields);
      AddHistoryEntry({
        action: 'apply_shared',
        filename: Result.filename,
        description: Describe(Result.filename),
      });
    });
    return Results.length;
  }, [AddHistoryEntry, UpdateFileFields]);

  const HandleGroupApplied = useCallback((Key: string, Results: SavedFileResult[]) => {
    RecordAppliedResults(Results, (Filename) => `Apply shared color → ${Filename}`);
    ClearSharedPendingEdit(Key);
    Refresh();
    PushToast('success', `Updated ${Results.length} file${Results.length !== 1 ? 's' : ''}`);
  }, [ClearSharedPendingEdit, PushToast, RecordAppliedResults, Refresh]);

  const HandlePendingEditChange = useCallback((Key: string, Edit: SharedPendingEdit) => {
    if (!SharedPendingEdits[Key]) PushSharedUndo();
    SetSharedPendingEdit(Key, Edit);
  }, [PushSharedUndo, SetSharedPendingEdit, SharedPendingEdits]);

  const HandleApplyAll = useCallback(async () => {
    if (PendingEntries.length === 0) return;
    SetApplyingAll(true);
    let TotalFiles = 0;
    let FailedGroups = 0;
    for (const Entry of PendingEntries) {
      const NewRgb = HexToRgb(Entry.Edit.newHex);
      if (!NewRgb) {
        ClearSharedPendingEdit(Entry.Key);
        FailedGroups += 1;
        continue;
      }
      try {
        const Results = await TauriCommands.ApplySharedColor(Entry.Edit.oldRgb, NewRgb, LocalThreshold);
        TotalFiles += RecordAppliedResults(Results, (Filename) => `Apply all shared → ${Filename}`);
        ClearSharedPendingEdit(Entry.Key);
      } catch (ErrorValue) {
        ClearSharedPendingEdit(Entry.Key);
        FailedGroups += 1;
        PushToast('error', `Could not apply shared color: ${String(ErrorValue)}`);
      }
    }
    Refresh();
    SetApplyingAll(false);
    if (FailedGroups > 0) PushToast('warning', `${FailedGroups} group${FailedGroups !== 1 ? 's' : ''} failed and were cleared`);
    else PushToast('success', `Applied across ${TotalFiles} file${TotalFiles !== 1 ? 's' : ''}`);
  }, [ClearSharedPendingEdit, LocalThreshold, PendingEntries, PushToast, RecordAppliedResults, Refresh]);

  const ApplyPaletteColor = useCallback((Hex: string) => {
    const TargetIndex = ActiveGroupRef.current ?? 0;
    const Group = GroupsRef.current[TargetIndex];
    if (!Group) return;
    const Normalized = NormalizeHex(Hex);
    if (!Normalized) return;
    HandlePendingEditChange(GroupKey(Group, TargetIndex), { newHex: Normalized, oldRgb: Group.rgb });
  }, [ActiveGroupRef, GroupsRef, HandlePendingEditChange]);

  useEffect(() => RegisterHandler(ApplyPaletteColor), [ApplyPaletteColor, RegisterHandler]);

  UseEditorShortcuts({
    OnSave: () => void HandleApplyAll(),
    OnSaveAll: () => void HandleApplyAll(),
    OnUndo: UndoSharedEdit,
    OnRedo: RedoSharedEdit,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative' }}>
      <div style={{
        padding: `${Space.Md}px ${Space.Xl}px`,
        display: 'flex',
        alignItems: 'center',
        gap: Space.Xl,
        flexShrink: 0,
        borderBottom: `${BorderWidth}px solid ${Color.Border}`,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: SliderGap, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: Font.SizeSm, color: Color.TextMuted }}>Match Threshold</span>
            <span style={{ fontSize: ThresholdValueFontSize, fontFamily: Font.Mono, color: Color.Text }}>
              {Math.round(LocalThreshold)}
            </span>
          </div>
          <input
            type="range"
            aria-label="Color match threshold"
            min={ThresholdMin}
            max={ThresholdMax}
            step={ThresholdStep}
            value={LocalThreshold}
            onChange={(Event) => HandleThresholdChange(Number(Event.target.value))}
            style={{ width: '100%', accentColor: Color.Text }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint }}>Stricter</span>
            <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint }}>Looser</span>
          </div>
        </div>
        {Groups.length > 0 && (
          <span style={{ fontSize: Font.SizeSm, color: Color.TextFaint, flexShrink: 0 }}>
            {IsApplyingAll ? 'Applying…' : `${Groups.length} group${Groups.length !== 1 ? 's' : ''}`}
          </span>
        )}
      </div>

      <UnsavedBar Count={PendingCount} Noun="group" OnDiscard={ClearAllSharedPendingEdits} />

      <div style={{ flex: 1, overflowY: 'auto', padding: `${Space.Sm}px ${Space.Md}px` }}>
        {Groups.length === 0 ? (
          <EmptyState
            Message={LoadedFileCount === 0 ? 'Load a folder first' : 'No shared colors found'}
            Height={EmptyStateHeight}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: LabelGap }}>
            {Groups.map((Group, Index) => {
              const Key = GroupKey(Group, Index);
              return (
                <SharedColorCard
                  key={Key}
                  Group={Group}
                  CardKey={Key}
                  Threshold={LocalThreshold}
                  IsActive={ActiveGroupIndex === Index}
                  OnActivate={() => SetActiveGroupIndex((Current) => Current === Index ? null : Index)}
                  PendingEdit={SharedPendingEdits[Key]}
                  OnPendingEditChange={HandlePendingEditChange}
                  OnNavigateToFile={NavigateToFileInEditor}
                  OnApplied={(Results) => HandleGroupApplied(Key, Results)}
                  OnToast={PushToast}
                />
              );
            })}
          </div>
        )}
      </div>

      <EditorBottomBar
        UnsavedCount={PendingCount}
        OnSave={() => void HandleApplyAll()}
        OnSaveAll={() => void HandleApplyAll()}
        OnUndo={UndoSharedEdit}
        OnRedo={RedoSharedEdit}
        CanUndo={SharedUndoStack.length > 0}
        CanRedo={SharedRedoStack.length > 0}
      />
    </div>
  );
}
