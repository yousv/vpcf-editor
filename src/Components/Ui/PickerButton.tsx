import { useRef, useState } from 'react';
import { UseAnchoredPosition } from '../../Hooks/UseAnchoredPosition';
import { UseDismissablePopover } from '../../Hooks/UseDismissablePopover';
import { UseHexDraft } from '../../Hooks/UseHexDraft';
import { UseInteractionState } from '../../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition, ZIndex } from '../../Theme';
import { Button } from './Button';
import { ColorInput } from './ColorInput';
import { EditIcon } from './Icons';
import { Input } from './Input';

interface PickerButtonProps {
  CurrentHex: string;
  OnInput?: (Hex: string) => void;
  OnCommit?: (Hex: string) => void;
  ButtonSize?: number;
  AriaLabel?: string;
}

const PopoverWidth = 232;
const PopoverHeight = 128;
const ColorColumnWidth = 48;
const FormMinHeight = 104;
const HexInputHeight = 30;
const HexInputMaxLength = 7;
const PopoverPadding = Space.Md;
const PopoverGap = 10;
const ActionGap = 6;
const ActionHeight = 28;
const BorderWidth = 1;

export function PickerButton({
  CurrentHex,
  OnInput,
  OnCommit,
  ButtonSize = Size.ButtonSm,
  AriaLabel,
}: PickerButtonProps) {
  const [IsOpen, SetOpen] = useState(false);
  const TriggerRef = useRef<HTMLButtonElement>(null);
  const { Position, PopupRef } = UseAnchoredPosition(TriggerRef, IsOpen, PopoverWidth, PopoverHeight);
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  UseDismissablePopover(IsOpen, () => SetOpen(false), PopupRef, TriggerRef);

  const { Draft, PreviewHex, ErrorMessage, HandleDraftChange, CommitDraft } = UseHexDraft({
    CurrentHex,
    OnChange: OnInput,
    OnCommit: (Hex) => {
      OnCommit?.(Hex);
      SetOpen(false);
    },
  });

  const TogglePicker = () => SetOpen((Open) => !Open);

  return (
    <>
      <button
        ref={TriggerRef}
        type="button"
        onClick={TogglePicker}
        title="Pick color"
        aria-label={AriaLabel ?? 'Pick color'}
        aria-expanded={IsOpen}
        {...InteractionHandlers}
        style={{
          width: ButtonSize,
          height: ButtonSize,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: IsOpen || IsHovered ? Color.SurfaceActive : Color.SurfaceRaised,
          border: `${BorderWidth}px solid ${IsOpen || IsHovered ? Color.BorderStrong : Color.Border}`,
          borderRadius: Radius.Md,
          color: IsOpen || IsHovered ? Color.Text : Color.TextMuted,
          cursor: 'pointer',
          padding: 0,
          transition: Transition.Quick,
          boxShadow: IsFocused ? Shadow.Focus : 'none',
        }}
      >
        <EditIcon Size={Size.SwatchOverlay} />
      </button>

      {IsOpen && Position && (
        <div
          ref={PopupRef}
          data-overlay="picker"
          style={{
            position: 'fixed',
            zIndex: ZIndex.Popup,
            top: Position.Top,
            left: Position.Left,
            width: PopoverWidth,
            background: Color.SurfaceRaised,
            border: `${BorderWidth}px solid ${Color.BorderStrong}`,
            borderRadius: Radius.Lg,
            padding: PopoverPadding,
            display: 'flex',
            flexDirection: 'column',
            gap: PopoverGap,
            boxShadow: Shadow.Lg,
          }}
        >
          <div style={{ display: 'flex', gap: PopoverGap, alignItems: 'stretch' }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: PopoverGap }}>
              <Input
                Value={Draft}
                OnChange={HandleDraftChange}
                MaxLength={HexInputMaxLength}
                Height={HexInputHeight}
                HasMonospaceFont
                AriaLabel="Hex color"
                Style={{ borderColor: ErrorMessage ? Color.Error : undefined }}
                OnKeyDown={(Event) => {
                  Event.stopPropagation();
                  if (Event.key === 'Enter') CommitDraft();
                }}
              />
              {ErrorMessage && (
                <span style={{ fontSize: Font.SizeXs, color: Color.Error }}>{ErrorMessage}</span>
              )}
              <div style={{ display: 'flex', gap: ActionGap, marginTop: 'auto' }}>
                <Button
                  Children="Cancel"
                  Height={ActionHeight}
                  Style={{ flex: 1 }}
                  AriaLabel="Cancel color selection"
                  OnClick={() => SetOpen(false)}
                />
                <Button
                  Children="Apply"
                  Variant="primary"
                  Height={ActionHeight}
                  Style={{ flex: 1 }}
                  AriaLabel="Apply color"
                  OnClick={CommitDraft}
                />
              </div>
            </div>
            <ColorInput
              Value={PreviewHex}
              OnChange={HandleDraftChange}
              Style={{ width: ColorColumnWidth, minHeight: FormMinHeight, flexShrink: 0 }}
            />
          </div>
        </div>
      )}
    </>
  );
}
