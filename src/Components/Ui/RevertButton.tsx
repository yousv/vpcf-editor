import { Color, Radius, Shadow, Size, Transition } from '../../Theme';
import { UseInteractionState } from '../../Hooks/UseInteractionState';
import { RefreshIcon } from './Icons';

interface RevertButtonProps {
  Title: string;
  AriaLabel: string;
  OnClick: () => void;
}

const BorderWidth = 1;

export function RevertButton({ Title, AriaLabel, OnClick }: RevertButtonProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      title={Title}
      aria-label={AriaLabel}
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        width: Size.ButtonSm,
        height: Size.ButtonSm,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'transparent',
        border: `${BorderWidth}px solid ${IsHovered ? Color.BorderStrong : Color.Border}`,
        borderRadius: Radius.Md,
        cursor: 'pointer',
        flexShrink: 0,
        padding: 0,
        color: IsHovered ? Color.Text : Color.TextMuted,
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      <RefreshIcon Size={Size.SwatchOverlay} />
    </button>
  );
}
