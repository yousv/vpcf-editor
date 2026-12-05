import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Transition } from '../Theme';
import { HistoryIcon } from './Ui/Icons';

interface HistoryToggleButtonProps {
  IsOpen: boolean;
  OnClick: () => void;
}

const TogglePadding = '0 12px';
const ToggleHeight = 32;
const ToggleGap = 6;
const BorderWidth = 1;

export function HistoryToggleButton({ IsOpen, OnClick }: HistoryToggleButtonProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      onClick={OnClick}
      title="Edit History"
      aria-label="Toggle edit history"
      aria-pressed={IsOpen}
      {...InteractionHandlers}
      style={{
        height: ToggleHeight,
        padding: TogglePadding,
        display: 'inline-flex',
        alignItems: 'center',
        gap: ToggleGap,
        background: IsOpen ? Color.SurfaceActive : IsHovered ? Color.SurfaceRaised : 'transparent',
        border: `${BorderWidth}px solid ${IsOpen ? Color.BorderStrong : IsHovered ? Color.Border : 'transparent'}`,
        borderRadius: Radius.Md,
        cursor: 'pointer',
        color: IsOpen || IsHovered ? Color.Text : Color.TextMuted,
        fontSize: Font.SizeXs,
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
        flexShrink: 0,
      }}
    >
      <HistoryIcon Size={Size.SwatchOverlay} />
      History
    </button>
  );
}
