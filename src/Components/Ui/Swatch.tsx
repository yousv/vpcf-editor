import type { CSSProperties } from 'react';
import { UseInteractionState } from '../../Hooks/UseInteractionState';
import { Color, Radius, Shadow, Size, Transition } from '../../Theme';

interface SwatchProps {
  HexColor: string;
  Size?: number;
  OnClick?: () => void;
  IsSelected?: boolean;
  Title?: string;
  Style?: CSSProperties;
}

const SwatchBorderWidth = 1.5;
const SwatchSelectedBorderWidth = 2;
const SwatchHoverScale = 1.06;
const SwatchPressedScale = 0.9;
const SelectedHaloColor = `${Color.White}2E`;
const HoverBorderColor = `${Color.White}88`;

export function Swatch({
  HexColor,
  Size: Dimension = Size.SwatchMd,
  OnClick,
  IsSelected = false,
  Title,
  Style,
}: SwatchProps) {
  const { IsHovered, IsPressed, IsFocused, InteractionHandlers } = UseInteractionState();

  const SharedStyle: CSSProperties = {
    width: Dimension,
    height: Dimension,
    borderRadius: Radius.Md,
    background: HexColor,
    border: `${SwatchBorderWidth}px solid ${IsSelected ? Color.White : IsHovered && OnClick ? HoverBorderColor : Color.Border}`,
    cursor: OnClick ? 'pointer' : 'default',
    flexShrink: 0,
    transition: Transition.Quick,
    transform: IsPressed && OnClick ? `scale(${SwatchPressedScale})` : IsHovered && OnClick ? `scale(${SwatchHoverScale})` : 'scale(1)',
    boxShadow: IsFocused ? Shadow.Focus : IsSelected ? `0 0 0 ${SwatchSelectedBorderWidth}px ${SelectedHaloColor}` : 'none',
    ...Style,
  };

  if (!OnClick) {
    return (
      <div
        title={Title ?? HexColor}
        onMouseEnter={InteractionHandlers.onMouseEnter}
        onMouseLeave={InteractionHandlers.onMouseLeave}
        style={SharedStyle}
      />
    );
  }

  return (
    <button
      type="button"
      title={Title ?? HexColor}
      aria-label={`Use color ${HexColor}`}
      onClick={OnClick}
      {...InteractionHandlers}
      style={SharedStyle}
    />
  );
}
