import { useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { UseHexDraft } from '../Hooks/UseHexDraft';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Size, Space, Transition } from '../Theme';
import type { SavedFileResult, SharedColorGroup, SharedPendingEdit, ToastType } from '../Types';
import { HexToRgb, NormalizeHex, RgbToHex, SafeHex } from '../Utils/ColorUtils';
import { TauriCommands } from '../Utils/TauriCommands';
import { Badge } from './Ui/Badge';
import { Button } from './Ui/Button';
import { Input } from './Ui/Input';
import { PickerButton } from './Ui/PickerButton';
import { RevertButton } from './Ui/RevertButton';
import { RgbFields } from './Ui/RgbFields';
import { SwatchPair } from './Ui/SwatchPair';

interface SharedColorCardProps {
  Group: SharedColorGroup;
  CardKey: string;
  Threshold: number;
  IsActive: boolean;
  OnActivate: () => void;
  PendingEdit?: SharedPendingEdit;
  OnPendingEditChange: (Key: string, Edit: SharedPendingEdit) => void;
  OnNavigateToFile: (Filename: string) => void;
  OnApplied: (Results: SavedFileResult[]) => void;
  OnToast: (Type: ToastType, Message: string) => void;
}

const RgbChannelCount = 3;
const AlphaChannelCount = 4;
const AlphaIndex = 3;
const GradientDivisor = Math.sqrt(3);
const ChannelFloor = 0;
const ChannelCeiling = 255;
const BorderWidth = 1;
const GradientHeight = 4;
const GradientRadius = 3;
const ApplyButtonWidth = 68;
const ConfirmYesWidth = 52;
const ConfirmNoWidth = 46;
const PillRadius = Radius.Full;
const FileRowPaddingVertical = 4;
const HexInputWidth = 96;
const HexDraftMaxLength = 7;
const UnsavedBackgroundAlpha = '18';
const UnsavedBorderAlpha = '40';
const PillPaddingVertical = Space.Xs - 3;
const PillPaddingHorizontal = Space.Sm + 2;
const CardGap = Space.Md;
const HeaderVerticalPadding = Space.Md;
const HeaderHorizontalPadding = Space.Lg;
const CardBottomGap = Space.Xs;

function ClampChannel(Value: number): number {
  return Math.min(ChannelCeiling, Math.max(ChannelFloor, Value));
}

function BuildRangeGradient(Rgb: number[], Threshold: number): string {
  const Delta = Math.round(Threshold / GradientDivisor);
  return `linear-gradient(to right, ${RgbToHex(Rgb.map((Channel) => ClampChannel(Channel - Delta)))}, ${RgbToHex(Rgb)}, ${RgbToHex(Rgb.map((Channel) => ClampChannel(Channel + Delta)))})`;
}

interface SharedFileRowProps {
  Filename: string;
  OnNavigate: () => void;
}

function SharedFileRow({ Filename, OnNavigate }: SharedFileRowProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      onClick={OnNavigate}
      {...InteractionHandlers}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        fontSize: Font.SizeSm,
        fontFamily: Font.Mono,
        color: IsHovered ? Color.Text : Color.TextMuted,
        padding: `${FileRowPaddingVertical}px 0`,
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        transition: Transition.Quick,
        boxShadow: IsFocused ? `0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
      }}
    >
      {Filename}
    </button>
  );
}

export function SharedColorCard({
  Group,
  CardKey,
  Threshold,
  IsActive,
  OnActivate,
  PendingEdit,
  OnPendingEditChange,
  OnNavigateToFile,
  OnApplied,
  OnToast,
}: SharedColorCardProps) {
  const DisplayMode = useAppStore((State) => State.Config.colorDisplayMode);
  const NormalizedOriginal = NormalizeHex(Group.hex) ?? SafeHex(Group.hex);
  const OriginalHex = NormalizedOriginal.toUpperCase();
  const CurrentHex = NormalizeHex(PendingEdit?.newHex ?? Group.hex) ?? SafeHex(Group.hex);
  const IsModified = CurrentHex.toUpperCase() !== OriginalHex;
  const RawRgb = HexToRgb(CurrentHex) ?? Group.rgb.slice(0, RgbChannelCount);
  const WithAlpha = (Rgb: number[]): number[] =>
    Group.rgb.length === AlphaChannelCount
      ? [...Rgb.slice(0, RgbChannelCount), Group.rgb[AlphaIndex] ?? ChannelCeiling]
      : Rgb.slice(0, RgbChannelCount);
  const CurrentRgb = WithAlpha(RawRgb);
  const RangeGradient = BuildRangeGradient(Group.rgb, Threshold);

  const [IsExpanded, SetExpanded] = useState(false);
  const [IsApplying, SetApplying] = useState(false);
  const [ShowConfirm, SetShowConfirm] = useState(false);
  const [IsHovered, SetHovered] = useState(false);
  const { IsFocused: IsSelectFocused, InteractionHandlers: SelectInteractionHandlers } = UseInteractionState();
  const { IsHovered: IsExpandHovered, IsFocused: IsExpandFocused, InteractionHandlers: ExpandInteractionHandlers } = UseInteractionState();

  const Notify = (Hex: string) => {
    const Normalized = NormalizeHex(Hex);
    if (!Normalized) return;
    OnPendingEditChange(CardKey, { newHex: Normalized, oldRgb: Group.rgb });
  };

  const { Draft: HexDraft, HandleDraftChange, CommitDraft: CommitHexDraft, ResetDraft } = UseHexDraft({
    CurrentHex,
    OnChange: Notify,
  });

  const HandleHexCommit = () => {
    if (!NormalizeHex(HexDraft)) {
      ResetDraft();
      return;
    }
    CommitHexDraft();
  };

  const DoApply = async () => {
    const Normalized = NormalizeHex(CurrentHex);
    if (!Normalized) {
      OnToast('error', 'Invalid color');
      return;
    }
    const NewRgb = WithAlpha(HexToRgb(Normalized) ?? []);
    if (NewRgb.every((Channel, Index) => Channel === Group.rgb[Index])) {
      OnToast('info', 'No change');
      return;
    }
    SetApplying(true);
    SetShowConfirm(false);
    try {
      const Results = await TauriCommands.ApplySharedColor(Group.rgb, NewRgb, Threshold);
      OnApplied(Results);
    } catch (ErrorValue) {
      OnToast('error', `Apply failed: ${String(ErrorValue)}`);
    } finally {
      SetApplying(false);
    }
  };

  const HandleRevert = () => {
    OnPendingEditChange(CardKey, { newHex: NormalizedOriginal, oldRgb: Group.rgb });
    OnToast('info', `Reverted ${OriginalHex}`);
  };

  return (
    <div
      onMouseEnter={() => SetHovered(true)}
      onMouseLeave={() => SetHovered(false)}
      style={{
        borderRadius: Radius.Lg,
        background: IsActive ? Color.SurfaceActive : IsHovered ? Color.SurfaceRaised : 'transparent',
        border: `${BorderWidth}px solid ${IsModified ? Color.Unsaved : IsActive ? Color.BorderStrong : 'transparent'}`,
        overflow: 'hidden',
        transition: Transition.Quick,
        marginBottom: CardBottomGap,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: CardGap, padding: `${HeaderVerticalPadding}px ${HeaderHorizontalPadding}px` }}>
        <button
          type="button"
          aria-label={`Select shared color ${Group.hex.toUpperCase()}`}
          onClick={OnActivate}
          {...SelectInteractionHandlers}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: CardGap,
            flex: 1,
            minWidth: 0,
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            textAlign: 'left',
            borderRadius: Radius.Sm,
            boxShadow: IsSelectFocused ? `0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
          }}
        >
          <div style={{ flexShrink: 0 }}>
            <SwatchPair
              HexColor={SafeHex(CurrentHex).toLowerCase()}
              OriginalHex={NormalizedOriginal.toLowerCase()}
              IsModified={IsModified}
              OverlayBorderColor={IsActive ? Color.SurfaceActive : Color.SurfaceRaised}
            />
            <div style={{
              width: Size.SwatchMd,
              height: GradientHeight,
              borderRadius: GradientRadius,
              background: RangeGradient,
              marginTop: Space.Xs,
              border: `${BorderWidth}px solid ${Color.Border}`,
            }} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm, flexWrap: 'wrap' }}>
              <span style={{ fontSize: Font.SizeSm, fontWeight: Font.WeightSemiBold, fontFamily: Font.Mono, color: Color.Text }}>
                {OriginalHex}
              </span>
              {IsModified && (
                <span style={{
                  fontSize: Font.SizeXs,
                  color: Color.Unsaved,
                  fontWeight: Font.WeightMedium,
                  background: `${Color.Unsaved}${UnsavedBackgroundAlpha}`,
                  border: `${BorderWidth}px solid ${Color.Unsaved}${UnsavedBorderAlpha}`,
                  borderRadius: PillRadius,
                  padding: `${PillPaddingVertical}px ${PillPaddingHorizontal}px`,
                  whiteSpace: 'nowrap',
                }}>
                  unsaved
                </span>
              )}
              {Group.fieldNames.map((FieldName) => (
                <Badge key={FieldName} Children={FieldName || 'gradient'} BadgeColor={Color.TextMuted} />
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm, marginTop: Space.Xs, flexWrap: 'wrap' }}>
              <Badge BadgeColor={Color.Warning} Children={`${Group.count} file${Group.count !== 1 ? 's' : ''}`} />
              <Badge BadgeColor={Color.TextFaint} Children={`${Group.total} instance${Group.total !== 1 ? 's' : ''}`} />
            </div>
          </div>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm, flexShrink: 0 }}>
          <button
            type="button"
            aria-expanded={IsExpanded}
            onClick={() => SetExpanded((Expanded) => !Expanded)}
            {...ExpandInteractionHandlers}
            style={{
              fontSize: Font.SizeXs,
              color: IsExpandHovered ? Color.Text : Color.TextMuted,
              padding: `${PillPaddingVertical}px ${Space.Xs}px`,
              background: IsExpanded ? Color.SurfaceActive : 'transparent',
              border: `${BorderWidth}px solid ${IsExpanded ? Color.Border : 'transparent'}`,
              borderRadius: Radius.Sm,
              cursor: 'pointer',
              transition: Transition.Quick,
              boxShadow: IsExpandFocused ? `0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
            }}
          >
            {IsExpanded ? 'hide files' : 'show files'}
          </button>
          {DisplayMode === 'rgb' ? (
            <RgbFields Rgb={CurrentRgb} OnChange={(Next) => Notify(RgbToHex(Next))} />
          ) : (
            <Input
              Value={HexDraft}
              OnChange={HandleDraftChange}
              OnBlur={HandleHexCommit}
              OnKeyDown={(Event) => {
                if (Event.key === 'Enter') HandleHexCommit();
                Event.stopPropagation();
              }}
              MaxLength={HexDraftMaxLength}
              Height={Size.InputHeightSm}
              Width={HexInputWidth}
              HasMonospaceFont
              AriaLabel={`New color for ${OriginalHex}`}
              Style={{ background: Color.Surface, flexShrink: 0 }}
            />
          )}

          <PickerButton CurrentHex={SafeHex(CurrentHex)} OnInput={Notify} ButtonSize={Size.ButtonSm} />

          {IsModified && (
            <RevertButton
              Title={`Revert to ${OriginalHex}`}
              AriaLabel={`Revert shared color ${OriginalHex}`}
              OnClick={HandleRevert}
            />
          )}

          {ShowConfirm ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: Space.Xs }}>
              <span style={{ fontSize: Font.SizeXs, color: Color.TextMuted, whiteSpace: 'nowrap' }}>{Group.count} files?</span>
              <Button Children="Yes" Variant="danger" Height={Size.ButtonSm} Width={ConfirmYesWidth} OnClick={() => void DoApply()} />
              <Button Children="No" Height={Size.ButtonSm} Width={ConfirmNoWidth} OnClick={() => SetShowConfirm(false)} />
            </div>
          ) : (
            <Button
              Children={IsApplying ? '…' : 'Apply'}
              Variant="primary"
              Height={Size.ButtonSm}
              Width={ApplyButtonWidth}
              OnClick={() => Group.count > 1 ? SetShowConfirm(true) : void DoApply()}
              IsDisabled={IsApplying}
            />
          )}
        </div>
      </div>

      {IsExpanded && (
        <div style={{
          borderTop: `${BorderWidth}px solid ${Color.Border}`,
          padding: `${Space.Sm}px ${Space.Xl}px`,
          background: Color.Surface,
        }}>
          {Group.files.map((Filename) => (
            <SharedFileRow key={Filename} Filename={Filename} OnNavigate={() => OnNavigateToFile(Filename)} />
          ))}
        </div>
      )}
    </div>
  );
}
