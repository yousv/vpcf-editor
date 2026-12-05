import type { CSSProperties } from 'react';
import { Color } from '../../Theme';

const DividerHeight = 1;

export function Divider({ Style }: { Style?: CSSProperties }) {
  return (
    <div style={{ height: DividerHeight, background: Color.Border, flexShrink: 0, ...Style }} />
  );
}
