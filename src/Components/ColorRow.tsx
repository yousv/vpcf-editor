import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { UseHexDraft } from '../Hooks/UseHexDraft';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition } from '../Theme';
import type { ColorDisplayMode, FileEditorState } from '../Types';
import { HexToRgb, NormalizeHex, RgbToHex, SafeHex } from '../Utils/ColorUtils';
import { Input } from './Ui/Input';
import { PickerButton } from './Ui/PickerButton';
import { RevertButton } from './Ui/RevertButton';
import { RgbFields } from './Ui/RgbFields';
import { SwatchPair } from './Ui/SwatchPair';

interface ColorRowProps {
  FieldIndex: number;
  EditorState: FileEditorState;
  DisplayMode: ColorDisplayMode;
  IsActive: boolean;
  OnActivate: () => void;
  OnBeforeEdit: () => void;
  OnChange: (Rgb: number[]) => void;
  OnCommit: (Hex: string) => void;
  OnRevert: () => void;
}

const RgbChannelCount = 3;
const AlphaChannelCount = 4;
const AlphaIndex = 3;
const ChannelMin = 0;
const ChannelMax = 255;
const HexDraftMaxLength = 7;
const AlphaDraftMaxLength = 3;
const BorderWidth = 1;
const AlphaSymbolFontSize = Font.SizeXs;
const RowGap = Space.Sm;
const NameFontSize = Font.SizeSm;
const HoverNameColor = `${Color.White}AA`;
const HexInputWidth = 96;
const AlphaInputWidth = 52;

function ClampAlpha(Value: number): number {
  return Math.min(ChannelMax, Math.max(ChannelMin, Value));
}

export function ColorRow({
  FieldIndex,
  EditorState,
  DisplayMode,
  IsActive,
  OnActivate,
  OnBeforeEdit,
  OnChange,
  OnCommit,
  OnRevert,
}: ColorRowProps) {
  const Field = EditorState.fields[FieldIndex];
  const OriginalRgb = EditorState.originalColors[FieldIndex] ?? [];
  const PendingChange = EditorState.pendingChanges[FieldIndex];
  const CurrentRgb = PendingChange?.newRgb ?? OriginalRgb;
  const HasAlpha = OriginalRgb.length === AlphaChannelCount;
  const CurrentHex = RgbToHex(CurrentRgb);
  const OriginalHex = RgbToHex(OriginalRgb);
  const IsModified = PendingChange !== undefined;
  const CurrentAlpha = CurrentRgb[AlphaIndex] ?? ChannelMax;

  const [AlphaDraft, SetAlphaDraft] = useState(String(CurrentAlpha));
  const [IsHovered, SetHovered] = useState(false);
  const IsRgbSessionActive = useRef(false);
  const { IsFocused: IsSelectFocused, InteractionHandlers: SelectInteractionHandlers } = UseInteractionState();

  useEffect(() => { if (HasAlpha) SetAlphaDraft(String(CurrentAlpha)); }, [CurrentAlpha, HasAlpha]);

  const WithAlpha = (Rgb: number[]): number[] =>
    HasAlpha ? [...Rgb.slice(0, RgbChannelCount), ClampAlpha(Rgb[AlphaIndex] ?? CurrentAlpha)] : Rgb.slice(0, RgbChannelCount);

  const { Draft: HexDraft, HandleDraftChange, CommitDraft: CommitHexDraft, ResetDraft } = UseHexDraft({
    CurrentHex,
    OnChange: (Hex) => {
      const Parsed = HexToRgb(Hex);
      if (Parsed) OnChange(WithAlpha(Parsed));
    },
    OnCommit,
  });

  const HandleHexCommit = () => {
    if (!NormalizeHex(HexDraft)) {
      ResetDraft();
      return;
    }
    CommitHexDraft();
  };

  const HandleAlphaChange = (Value: string) => {
    SetAlphaDraft(Value);
    const Parsed = parseInt(Value, 10);
    if (!Number.isFinite(Parsed)) return;
    OnChange([...CurrentRgb.slice(0, RgbChannelCount), ClampAlpha(Parsed)]);
  };

  const HandleAlphaCommit = () => {
    const Parsed = parseInt(AlphaDraft, 10);
    if (!Number.isFinite(Parsed)) {
      SetAlphaDraft(String(CurrentAlpha));
      return;
    }
    const Clamped = ClampAlpha(Parsed);
    SetAlphaDraft(String(Clamped));
    OnChange([...CurrentRgb.slice(0, RgbChannelCount), Clamped]);
    OnCommit(RgbToHex([...CurrentRgb.slice(0, RgbChannelCount), Clamped]));
  };

  const HandlePickerInput = (Hex: string) => {
    const Normalized = NormalizeHex(Hex);
    if (!Normalized) return;
    const Parsed = HexToRgb(Normalized);
    if (!Parsed) return;
    OnBeforeEdit();
    OnChange(WithAlpha(Parsed));
    OnCommit(Normalized.toUpperCase());
  };

  const HandleRgbFocus = () => {
    if (IsRgbSessionActive.current) return;
    OnBeforeEdit();
    IsRgbSessionActive.current = true;
  };

  const HandleRgbBlur = (Event: FocusEvent<HTMLDivElement>) => {
    if (Event.currentTarget.contains(Event.relatedTarget as Node)) return;
    IsRgbSessionActive.current = false;
  };

  return (
    <div
      onMouseEnter={() => SetHovered(true)}
      onMouseLeave={() => SetHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: RowGap,
        padding: `0 ${Space.Md}px`,
        height: Size.RowHeight,
        borderRadius: Radius.Lg,
        flexShrink: 0,
        background: IsActive ? Color.SurfaceActive : IsHovered ? Color.SurfaceRaised : 'transparent',
        border: `${BorderWidth}px solid ${IsModified ? Color.Unsaved : IsActive ? Color.BorderStrong : 'transparent'}`,
        transition: Transition.Quick,
      }}
    >
      <button
        type="button"
        aria-label={`Select color field ${Field?.fieldName ?? FieldIndex}`}
        onClick={OnActivate}
        {...SelectInteractionHandlers}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: RowGap,
          flex: 1,
          minWidth: 0,
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          textAlign: 'left',
          borderRadius: Radius.Sm,
          boxShadow: IsSelectFocused ? Shadow.Focus : 'none',
        }}
      >
        <SwatchPair
          HexColor={SafeHex(CurrentHex).toLowerCase()}
          OriginalHex={SafeHex(OriginalHex).toLowerCase()}
          IsModified={IsModified}
        />
        <span style={{
          fontSize: NameFontSize,
          color: IsActive ? Color.Text : IsHovered ? HoverNameColor : Color.TextMuted,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          transition: Transition.Quick,
        }}>
          {Field?.fieldName ?? ''}
        </span>
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: RowGap, flexShrink: 0 }} onBlur={HandleRgbBlur}>
        {DisplayMode === 'rgb' ? (
          <RgbFields
            Rgb={CurrentRgb}
            ChannelCount={HasAlpha ? AlphaChannelCount : RgbChannelCount}
            OnChange={OnChange}
            OnCommit={OnCommit}
            OnFocus={HandleRgbFocus}
          />
        ) : (
          <Input
            Value={HexDraft}
            OnChange={HandleDraftChange}
            OnBlur={HandleHexCommit}
            OnFocus={OnBeforeEdit}
            OnKeyDown={(Event) => {
              if (Event.key === 'Enter') HandleHexCommit();
              Event.stopPropagation();
            }}
            MaxLength={HexDraftMaxLength}
            Height={Size.InputHeightSm}
            Width={HexInputWidth}
            HasMonospaceFont
            AriaLabel={`Hex value for ${Field?.fieldName ?? FieldIndex}`}
            Style={{ background: Color.Surface, flexShrink: 0 }}
          />
        )}

        {HasAlpha && DisplayMode !== 'rgb' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: Space.Xs, flexShrink: 0 }}>
            <span style={{ fontSize: AlphaSymbolFontSize, color: Color.TextFaint, fontFamily: Font.Mono }}>α</span>
            <Input
              Value={AlphaDraft}
              OnChange={HandleAlphaChange}
              OnBlur={HandleAlphaCommit}
              OnFocus={OnBeforeEdit}
              OnKeyDown={(Event) => {
                if (Event.key === 'Enter') HandleAlphaCommit();
                Event.stopPropagation();
              }}
              MaxLength={AlphaDraftMaxLength}
              Height={Size.InputHeightSm}
              Width={AlphaInputWidth}
              HasMonospaceFont
              AriaLabel="Alpha value"
              Style={{ background: Color.Surface, flexShrink: 0 }}
            />
          </div>
        )}

        {IsModified && (
          <RevertButton
            Title={`Revert to ${OriginalHex.toUpperCase()}`}
            AriaLabel={`Revert ${Field?.fieldName ?? FieldIndex}`}
            OnClick={OnRevert}
          />
        )}

        <PickerButton CurrentHex={SafeHex(CurrentHex)} OnInput={HandlePickerInput} ButtonSize={Size.ButtonSm} />
      </div>
    </div>
  );
}
