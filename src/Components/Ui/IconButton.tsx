import type { CSSProperties, ReactNode } from 'react';
import { UseInteractionState } from '../../Hooks/UseInteractionState';
import { Color, Radius, Shadow, Transition } from '../../Theme';

interface IconButtonProps {
  Children: ReactNode;
  OnClick: () => void;
  Title?: string;
  AriaLabel?: string;
  IsDisabled?: boolean;
  Size?: number;
  Style?: CSSProperties;
  Type?: 'button' | 'submit';
}

const IconButtonDefaultSize = 28;
const PressedScale = 0.93;
const DisabledOpacity = 0.3;
const BorderWidth = 1;

export function IconButton({
  Children,
  OnClick,
  Title,
  AriaLabel,
  IsDisabled = false,
  Size = IconButtonDefaultSize,
  Style,
  Type = 'button',
}: IconButtonProps) {
  const { IsHovered, IsPressed, IsFocused, InteractionHandlers } = UseInteractionState(IsDisabled);

  return (
    <button
      type={Type}
      title={Title}
      aria-label={AriaLabel ?? Title}
      onClick={OnClick}
      disabled={IsDisabled}
      {...InteractionHandlers}
      style={{
        width: Size,
        height: Size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: IsPressed ? Color.SurfaceHigh : IsHovered ? Color.SurfaceActive : 'transparent',
        border: `${BorderWidth}px solid ${IsHovered ? Color.Border : 'transparent'}`,
        borderRadius: Radius.Md,
        cursor: IsDisabled ? 'default' : 'pointer',
        opacity: IsDisabled ? DisabledOpacity : 1,
        transition: Transition.Quick,
        transform: IsPressed ? `scale(${PressedScale})` : 'scale(1)',
        boxShadow: IsFocused ? Shadow.Focus : 'none',
        padding: 0,
        flexShrink: 0,
        color: IsHovered ? Color.Text : Color.TextMuted,
        ...Style,
      }}
    >
      {Children}
    </button>
  );
}
