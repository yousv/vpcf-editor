import type { CSSProperties, ReactNode, Ref } from 'react';
import { UseInteractionState } from '../../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Transition } from '../../Theme';

type ButtonVariant = 'default' | 'primary' | 'ghost' | 'danger';

interface ButtonProps {
  Children: ReactNode;
  OnClick?: () => void;
  Variant?: ButtonVariant;
  Height?: number;
  Width?: number | string;
  IsDisabled?: boolean;
  Style?: CSSProperties;
  Title?: string;
  AriaLabel?: string;
  Type?: 'button' | 'submit';
  ButtonRef?: Ref<HTMLButtonElement>;
}

const DisabledOpacity = 0.38;
const PressedScale = 0.965;
const ButtonHorizontalPadding = 14;
const ButtonGap = 6;
const ButtonLetterSpacing = '0.01em';
const BorderWidth = 1;
const PrimaryHoverColor = `${Color.White}E8`;
const PrimaryPressedColor = `${Color.White}CC`;

function GetVariantStyle(Variant: ButtonVariant, Interaction: { IsHovered: boolean; IsPressed: boolean; IsDisabled: boolean }): CSSProperties {
  const { IsHovered, IsPressed, IsDisabled } = Interaction;
  switch (Variant) {
    case 'primary':
      return {
        background: IsDisabled ? Color.TextFaint : IsPressed ? PrimaryPressedColor : IsHovered ? PrimaryHoverColor : Color.White,
        borderColor: IsDisabled ? Color.TextFaint : IsPressed ? PrimaryPressedColor : IsHovered ? PrimaryHoverColor : Color.White,
        color: Color.Background,
      };
    case 'ghost':
      return {
        background: IsPressed ? Color.SurfaceActive : IsHovered ? Color.SurfaceRaised : 'transparent',
        borderColor: 'transparent',
        color: IsHovered ? Color.Text : Color.TextMuted,
      };
    case 'danger':
      return {
        background: IsPressed || IsHovered ? Color.ErrorDark : Color.Error,
        borderColor: IsPressed || IsHovered ? Color.ErrorDark : Color.Error,
        color: Color.White,
      };
    default:
      return {
        background: IsPressed ? Color.SurfaceHigh : IsHovered ? Color.SurfaceActive : Color.SurfaceRaised,
        borderColor: IsHovered ? Color.BorderStrong : Color.Border,
        color: IsHovered ? Color.Text : Color.TextMuted,
      };
  }
}

export function Button({
  Children,
  OnClick,
  Variant = 'default',
  Height = Size.ButtonMd,
  Width,
  IsDisabled = false,
  Style,
  Title,
  AriaLabel,
  Type = 'button',
  ButtonRef,
}: ButtonProps) {
  const { IsHovered, IsPressed, IsFocused, InteractionHandlers } = UseInteractionState(IsDisabled);

  return (
    <button
      ref={ButtonRef}
      type={Type}
      onClick={OnClick}
      disabled={IsDisabled}
      title={Title}
      aria-label={AriaLabel}
      {...InteractionHandlers}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: ButtonGap,
        height: Height,
        width: Width ?? 'auto',
        padding: Width === undefined ? `0 ${ButtonHorizontalPadding}px` : 0,
        borderRadius: Radius.Md,
        border: `${BorderWidth}px solid`,
        fontSize: Font.SizeSm,
        fontWeight: Font.WeightMedium,
        fontFamily: Font.Sans,
        letterSpacing: ButtonLetterSpacing,
        cursor: IsDisabled ? 'not-allowed' : 'pointer',
        opacity: IsDisabled ? DisabledOpacity : 1,
        transition: Transition.Quick,
        whiteSpace: 'nowrap',
        flexShrink: 0,
        transform: IsPressed ? `scale(${PressedScale})` : 'scale(1)',
        boxShadow: IsFocused ? Shadow.Focus : 'none',
        ...GetVariantStyle(Variant, { IsHovered, IsPressed, IsDisabled }),
        ...Style,
      }}
    >
      {Children}
    </button>
  );
}
