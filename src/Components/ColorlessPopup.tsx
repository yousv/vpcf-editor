import { useRef, useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { UseAnchoredPosition } from '../Hooks/UseAnchoredPosition';
import { UseDismissablePopover } from '../Hooks/UseDismissablePopover';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition, ZIndex } from '../Theme';
import { CloseIcon, WarningIcon } from './Ui/Icons';

interface ColorlessPopupProps {
  Filenames: string[];
}

const PopupWidth = Size.PopupWidth;
const PopupRowHeight = Size.MenuRowHeight;
const PopupHeaderHeight = Size.HeaderHeight;
const PopupDescriptionHeight = Size.RowHeight;
const TriggerSize = Size.ButtonSm;
const BorderWidth = 1;
const TitleLetterSpacing = '0.07em';
const DescriptionLineHeight = 1.5;
const RowLineHeight = 1.6;
const CloseButtonSize = Size.ButtonSm;
const CloseIconSize = Size.SwatchOverlay;
const RowPaddingVertical = 3;

function ColorlessFileRow({ Filename, OnOpen }: { Filename: string; OnOpen: () => void }) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      onClick={OnOpen}
      {...InteractionHandlers}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        fontSize: Font.SizeXs,
        fontFamily: Font.Mono,
        color: IsHovered ? Color.Text : Color.TextMuted,
        padding: `${RowPaddingVertical}px ${Space.Xs}px`,
        lineHeight: RowLineHeight,
        background: IsHovered ? Color.SurfaceActive : 'none',
        border: 'none',
        cursor: 'pointer',
        borderRadius: Radius.Sm,
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      {Filename}
    </button>
  );
}

export function ColorlessPopup({ Filenames }: ColorlessPopupProps) {
  const SetSelectedFilename = useAppStore((State) => State.SetSelectedFilename);
  const SetActiveTab = useAppStore((State) => State.SetActiveTab);
  const [IsOpen, SetOpen] = useState(false);
  const TriggerRef = useRef<HTMLButtonElement>(null);
  const PopupHeight = Math.min(Size.PopupHeight, Filenames.length * PopupRowHeight + PopupHeaderHeight + PopupDescriptionHeight);
  const { Position, PopupRef } = UseAnchoredPosition(TriggerRef, IsOpen, PopupWidth, PopupHeight);
  const TriggerInteraction = UseInteractionState();
  const CloseInteraction = UseInteractionState();

  UseDismissablePopover(IsOpen, () => SetOpen(false), PopupRef, TriggerRef);

  const HandleOpenFile = (Filename: string) => {
    SetSelectedFilename(Filename);
    SetActiveTab('RawText');
    SetOpen(false);
  };

  return (
    <>
      <button
        ref={TriggerRef}
        type="button"
        aria-label={`${Filenames.length} file${Filenames.length !== 1 ? 's' : ''} with no color fields`}
        title={`${Filenames.length} file${Filenames.length !== 1 ? 's' : ''} with no color fields`}
        aria-expanded={IsOpen}
        onClick={() => SetOpen((Open) => !Open)}
        {...TriggerInteraction.InteractionHandlers}
        style={{
          width: TriggerSize,
          height: TriggerSize,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: IsOpen ? Color.SurfaceActive : TriggerInteraction.IsHovered ? Color.SurfaceRaised : 'transparent',
          border: `${BorderWidth}px solid ${IsOpen || TriggerInteraction.IsHovered ? Color.Border : 'transparent'}`,
          borderRadius: Radius.Md,
          color: Color.Warning,
          cursor: 'pointer',
          padding: 0,
          transition: Transition.Quick,
          flexShrink: 0,
          boxShadow: TriggerInteraction.IsFocused ? Shadow.Focus : 'none',
        }}
      >
        <WarningIcon Size={Size.SwatchOverlay} />
      </button>

      {IsOpen && Position && (
        <div
          ref={PopupRef}
          data-overlay="colorless"
          role="dialog"
          aria-label="Files with no color fields"
          onKeyDown={(Event) => Event.stopPropagation()}
          style={{
            position: 'fixed',
            top: Position.Top,
            left: Position.Left,
            zIndex: ZIndex.Popup,
            width: PopupWidth,
            maxHeight: Size.PopupHeight,
            overflowY: 'auto',
            background: Color.SurfaceRaised,
            border: `${BorderWidth}px solid ${Color.BorderStrong}`,
            borderRadius: Radius.Lg,
            padding: Space.Md,
            boxShadow: Shadow.Lg,
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: Space.Sm,
            marginBottom: Space.Sm,
          }}>
            <span style={{
              fontSize: Font.SizeXs,
              color: Color.Warning,
              fontWeight: Font.WeightSemiBold,
              letterSpacing: TitleLetterSpacing,
            }}>
              No color fields found
            </span>
            <button
              type="button"
              aria-label="Close warning"
              onClick={() => SetOpen(false)}
              {...CloseInteraction.InteractionHandlers}
              style={{
                width: CloseButtonSize,
                height: CloseButtonSize,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'none',
                border: 'none',
                color: CloseInteraction.IsHovered ? Color.Text : Color.TextFaint,
                cursor: 'pointer',
                padding: 0,
                flexShrink: 0,
                borderRadius: Radius.Sm,
                boxShadow: CloseInteraction.IsFocused ? Shadow.Focus : 'none',
              }}
            >
              <CloseIcon Size={CloseIconSize} />
            </button>
          </div>
          <div style={{ fontSize: Font.SizeXs, color: Color.TextFaint, marginBottom: Space.Md, lineHeight: DescriptionLineHeight }}>
            These .vpcf files contain no recognised color values:
          </div>
          {Filenames.map((Filename) => (
            <ColorlessFileRow
              key={Filename}
              Filename={Filename}
              OnOpen={() => HandleOpenFile(Filename)}
            />
          ))}
        </div>
      )}
    </>
  );
}
