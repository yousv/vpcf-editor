import type { ReactNode } from 'react';
import { Color, Font, Space } from '../../Theme';

interface EmptyStateProps {
  Message: string;
  Height?: number | string;
  Icon?: ReactNode;
  Action?: ReactNode;
}

export function EmptyState({ Message, Height, Icon, Action }: EmptyStateProps) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Space.Md,
      height: Height,
      flex: Height === undefined ? 1 : undefined,
      color: Color.TextMuted,
      fontSize: Font.SizeMd,
      padding: Space.Xl,
    }}>
      {Icon}
      <span>{Message}</span>
      {Action}
    </div>
  );
}
