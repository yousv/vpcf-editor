import { useState, type CSSProperties } from 'react';
import { useAppStore } from '../Store/AppStore';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition } from '../Theme';
import { DispatchRawTextExternalChange } from '../Utils/AppEvents';
import { ReplaceMatches } from '../Utils/FindReplaceUtils';
import { TauriCommands } from '../Utils/TauriCommands';
import { Button } from './Ui/Button';
import { CheckIcon } from './Ui/Icons';
import { Input } from './Ui/Input';

type BatchMode = 'none' | 'findReplace' | 'firstLine';

const BorderWidth = 1;
const TriggerIconSize = 12;
const PanelHorizontalPadding = Space.Xl;
const FileListMaxHeight = Size.HeaderHeight * 2 + Space.Xl;
const FileListGap = 2;
const CheckboxSize = Size.SwatchOverlay;
const LabelLetterSpacing = '0.08em';
const RunButtonWidth = 110;
const TargetGap = Space.Sm;
const TogglePaddingVertical = Space.Xs - 2;

const LabelStyle: CSSProperties = {
  fontSize: Font.SizeXs,
  color: Color.TextMuted,
  fontWeight: Font.WeightMedium,
  letterSpacing: LabelLetterSpacing,
  textTransform: 'uppercase',
  flexShrink: 0,
};

export function BatchPanel() {
  const LoadedFiles = useAppStore((State) => State.LoadedFiles);
  const UpdateFileFields = useAppStore((State) => State.UpdateFileFields);
  const PushToast = useAppStore((State) => State.PushToast);
  const [Mode, SetMode] = useState<BatchMode>('none');
  const [Search, SetSearch] = useState('');
  const [Replacement, SetReplacement] = useState('');
  const [NewFirstLine, SetNewFirstLine] = useState('');
  const [TargetAll, SetTargetAll] = useState(true);
  const [SelectedFiles, SetSelectedFiles] = useState<Set<string>>(new Set());
  const [IsRunning, SetRunning] = useState(false);

  const GetTargets = (): string[] => TargetAll
    ? LoadedFiles.map((File) => File.filename)
    : Array.from(SelectedFiles);

  const ToggleFile = (Filename: string) => {
    SetSelectedFiles((Current) => {
      const Next = new Set(Current);
      if (Next.has(Filename)) Next.delete(Filename);
      else Next.add(Filename);
      return Next;
    });
  };

  const RunFindReplace = async () => {
    if (!Search.trim()) {
      PushToast('warning', 'Search term is empty');
      return;
    }
    const Targets = GetTargets();
    if (Targets.length === 0) {
      PushToast('warning', 'No files selected');
      return;
    }
    SetRunning(true);
    let UpdatedCount = 0;
    try {
      for (const Filename of Targets) {
        const RawContent = await TauriCommands.ReadFileContent(Filename);
        const ResultValue = ReplaceMatches(RawContent, Search, Replacement);
        if (ResultValue.Count === 0) continue;
        const Saved = await TauriCommands.SaveRawText(Filename, ResultValue.Content);
        UpdateFileFields(Saved.filename, Saved.fields);
        DispatchRawTextExternalChange(Filename, ResultValue.Content);
        UpdatedCount += 1;
      }
      PushToast('success', `Replaced in ${UpdatedCount} file${UpdatedCount !== 1 ? 's' : ''}`);
    } catch (ErrorValue) {
      PushToast('error', `Batch replace failed: ${String(ErrorValue)}`);
    } finally {
      SetRunning(false);
    }
  };

  const RunFirstLine = async () => {
    if (!NewFirstLine.trim()) {
      PushToast('warning', 'New first line is empty');
      return;
    }
    const Targets = GetTargets();
    if (Targets.length === 0) {
      PushToast('warning', 'No files selected');
      return;
    }
    SetRunning(true);
    let UpdatedCount = 0;
    try {
      for (const Filename of Targets) {
        const RawContent = await TauriCommands.ReadFileContent(Filename);
        const Lines = RawContent.split('\n');
        Lines[0] = NewFirstLine;
        const NewContent = Lines.join('\n');
        const Saved = await TauriCommands.SaveRawText(Filename, NewContent);
        UpdateFileFields(Saved.filename, Saved.fields);
        DispatchRawTextExternalChange(Filename, NewContent);
        UpdatedCount += 1;
      }
      PushToast('success', `Updated first line in ${UpdatedCount} file${UpdatedCount !== 1 ? 's' : ''}`);
    } catch (ErrorValue) {
      PushToast('error', `Batch edit failed: ${String(ErrorValue)}`);
    } finally {
      SetRunning(false);
    }
  };

  const ToggleMode = (NextMode: BatchMode) => {
    SetMode((Current) => Current === NextMode ? 'none' : NextMode);
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm, flexShrink: 0 }}>
        <Button
          Children="Batch Replace"
          Height={Size.ButtonSm}
          OnClick={() => ToggleMode('findReplace')}
          Style={Mode === 'findReplace' ? { borderColor: Color.BorderStrong, color: Color.Text } : undefined}
        />
        <Button
          Children="Batch First Line"
          Height={Size.ButtonSm}
          OnClick={() => ToggleMode('firstLine')}
          Style={Mode === 'firstLine' ? { borderColor: Color.BorderStrong, color: Color.Text } : undefined}
        />
      </div>

      {Mode !== 'none' && (
        <div style={{
          padding: `${Space.Md}px ${PanelHorizontalPadding}px`,
          borderBottom: `${BorderWidth}px solid ${Color.Border}`,
          background: Color.SurfaceRaised,
          display: 'flex',
          flexDirection: 'column',
          gap: Space.Md,
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: Space.Xl }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: Space.Sm, flex: 1 }}>
              {Mode === 'findReplace' ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: Space.Md }}>
                    <span style={LabelStyle}>Find</span>
                    <Input Value={Search} OnChange={SetSearch} Placeholder="Text to find…" Height={Size.InputHeightSm} Style={{ flex: 1 }} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: Space.Md }}>
                    <span style={LabelStyle}>With</span>
                    <Input Value={Replacement} OnChange={SetReplacement} Placeholder="Replace with…" Height={Size.InputHeightSm} Style={{ flex: 1 }} />
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: Space.Md }}>
                  <span style={LabelStyle}>Line 1</span>
                  <Input Value={NewFirstLine} OnChange={SetNewFirstLine} Placeholder="New first line content…" Height={Size.InputHeightSm} Style={{ flex: 1 }} HasMonospaceFont />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: Space.Sm }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: TargetGap, flexWrap: 'wrap' }}>
                <span style={LabelStyle}>Apply to</span>
                <ToggleButton Label="All files" IsActive={TargetAll} OnClick={() => SetTargetAll(true)} />
                <ToggleButton Label="Selected" IsActive={!TargetAll} OnClick={() => SetTargetAll(false)} />
              </div>
              {!TargetAll && (
                <div style={{ maxHeight: FileListMaxHeight, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: FileListGap }}>
                  {LoadedFiles.map((File) => (
                    <ToggleButton
                      key={File.filename}
                      Label={File.filename}
                      IsActive={SelectedFiles.has(File.filename)}
                      OnClick={() => ToggleFile(File.filename)}
                      HasMonospaceFont
                    />
                  ))}
                </div>
              )}
            </div>

            <Button
              Children={IsRunning ? 'Running…' : 'Run'}
              Variant="primary"
              Height={Size.ButtonMd}
              Width={RunButtonWidth}
              OnClick={() => void (Mode === 'findReplace' ? RunFindReplace() : RunFirstLine())}
              IsDisabled={IsRunning}
            />
          </div>
        </div>
      )}
    </>
  );
}

function ToggleButton({
  Label,
  IsActive,
  OnClick,
  HasMonospaceFont = false,
}: {
  Label: string;
  IsActive: boolean;
  OnClick: () => void;
  HasMonospaceFont?: boolean;
}) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      aria-pressed={IsActive}
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: Space.Sm,
        maxWidth: Size.DialogWidth,
        padding: `${TogglePaddingVertical}px ${Space.Sm}px`,
        background: IsActive ? Color.SurfaceActive : 'transparent',
        border: `${BorderWidth}px solid ${IsHovered || IsActive ? Color.BorderStrong : Color.Border}`,
        borderRadius: Radius.Md,
        cursor: 'pointer',
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      <span style={{
        width: CheckboxSize,
        height: CheckboxSize,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: `${BorderWidth}px solid ${IsActive ? Color.Text : Color.BorderStrong}`,
        borderRadius: Radius.Sm,
        color: Color.Text,
        flexShrink: 0,
      }}>
        {IsActive && <CheckIcon Size={TriggerIconSize} />}
      </span>
      <span style={{
        fontSize: Font.SizeSm,
        color: IsActive ? Color.Text : Color.TextMuted,
        fontFamily: HasMonospaceFont ? Font.Mono : Font.Sans,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>
        {Label}
      </span>
    </button>
  );
}
