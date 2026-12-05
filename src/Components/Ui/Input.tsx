import type { CSSProperties, KeyboardEvent, Ref } from 'react';
import { UseInteractionState } from '../../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Transition } from '../../Theme';

interface InputProps {
  Value: string;
  OnChange: (Value: string) => void;
  OnBlur?: () => void;
  OnFocus?: () => void;
  OnKeyDown?: (Event: KeyboardEvent<HTMLInputElement>) => void;
  Placeholder?: string;
  Height?: number;
  Width?: number | string;
  HasMonospaceFont?: boolean;
  Style?: CSSProperties;
  ShouldAutoFocus?: boolean;
  MaxLength?: number;
  AriaLabel?: string;
  Type?: string;
  InputRef?: Ref<HTMLInputElement>;
}

const InputHorizontalPadding = 12;
const BorderWidth = 1;

export function Input({
  Value,
  OnChange,
  OnBlur,
  OnFocus,
  OnKeyDown,
  Placeholder,
  Height = Size.InputHeight,
  Width,
  HasMonospaceFont = false,
  Style,
  ShouldAutoFocus,
  MaxLength,
  AriaLabel,
  Type = 'text',
  InputRef,
}: InputProps) {
  const { IsFocused, InteractionHandlers } = UseInteractionState();

  const HandleFocus = () => {
    InteractionHandlers.onFocus();
    OnFocus?.();
  };

  const HandleBlur = () => {
    InteractionHandlers.onBlur();
    OnBlur?.();
  };

  return (
    <input
      ref={InputRef}
      type={Type}
      value={Value}
      onChange={(Event) => OnChange(Event.target.value)}
      onBlur={HandleBlur}
      onFocus={HandleFocus}
      onKeyDown={OnKeyDown}
      placeholder={Placeholder}
      aria-label={AriaLabel ?? Placeholder}
      autoFocus={ShouldAutoFocus}
      maxLength={MaxLength}
      style={{
        height: Height,
        width: Width ?? '100%',
        padding: `0 ${InputHorizontalPadding}px`,
        background: Color.SurfaceActive,
        border: `${BorderWidth}px solid ${IsFocused ? Color.BorderStrong : Color.Border}`,
        borderRadius: Radius.Md,
        color: Color.Text,
        fontSize: Font.SizeSm,
        fontFamily: HasMonospaceFont ? Font.Mono : Font.Sans,
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
        ...Style,
      }}
    />
  );
}
