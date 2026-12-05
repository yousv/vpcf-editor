import type { ReactNode } from 'react';
import { Color, Font, Radius } from '../../Theme';

interface BadgeProps {
  Children: ReactNode;
  BadgeColor?: string;
}

const BadgeHorizontalPadding = 8;
const BadgeVerticalPadding = 2;
const BadgeBackgroundAlpha = '12';
const BadgeBorderAlpha = '28';
const BadgeLetterSpacing = '0.01em';
const BorderWidth = 1;

export function Badge({ Children, BadgeColor = Color.TextMuted }: BadgeProps) {
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: `${BadgeVerticalPadding}px ${BadgeHorizontalPadding}px`,
      borderRadius: Radius.Sm,
      background: `${BadgeColor}${BadgeBackgroundAlpha}`,
      border: `${BorderWidth}px solid ${BadgeColor}${BadgeBorderAlpha}`,
      fontSize: Font.SizeXs,
      fontWeight: Font.WeightMedium,
      color: BadgeColor,
      whiteSpace: 'nowrap',
      letterSpacing: BadgeLetterSpacing,
    }}>
      {Children}
    </span>
  );
}
