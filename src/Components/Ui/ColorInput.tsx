import type { CSSProperties } from 'react';
import { Radius } from '../../Theme';

interface ColorInputProps {
  Value: string;
  OnChange: (Hex: string) => void;
  AriaLabel?: string;
  Style?: CSSProperties;
}

const BorderWidth = 0;

export function ColorInput({ Value, OnChange, AriaLabel = 'Native color picker', Style }: ColorInputProps) {
  return (
    <input
      type="color"
      aria-label={AriaLabel}
      value={Value}
      onChange={(Event) => OnChange(Event.target.value)}
      style={{
        width: '100%',
        border: `${BorderWidth}px solid transparent`,
        padding: 0,
        cursor: 'crosshair',
        borderRadius: Radius.Md,
        background: 'none',
        ...Style,
      }}
    />
  );
}
