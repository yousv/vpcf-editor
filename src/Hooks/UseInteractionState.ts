import { useState } from 'react';

export interface InteractionHandlers {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onMouseDown: () => void;
  onMouseUp: () => void;
  onFocus: () => void;
  onBlur: () => void;
}

export interface InteractionState {
  IsHovered: boolean;
  IsPressed: boolean;
  IsFocused: boolean;
  InteractionHandlers: InteractionHandlers;
}

export function UseInteractionState(IsDisabled = false): InteractionState {
  const [IsHovered, SetHovered] = useState(false);
  const [IsPressed, SetPressed] = useState(false);
  const [IsFocused, SetFocused] = useState(false);

  return {
    IsHovered: IsHovered && !IsDisabled,
    IsPressed: IsPressed && !IsDisabled,
    IsFocused,
    InteractionHandlers: {
      onMouseEnter: () => SetHovered(true),
      onMouseLeave: () => { SetHovered(false); SetPressed(false); },
      onMouseDown: () => SetPressed(true),
      onMouseUp: () => SetPressed(false),
      onFocus: () => SetFocused(true),
      onBlur: () => { SetFocused(false); SetPressed(false); },
    },
  };
}
