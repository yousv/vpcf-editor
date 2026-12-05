import type { CSSProperties, ReactNode } from 'react';
import { UseEscapeKey } from '../../Hooks/UseEscapeKey';
import { Color, Radius, Shadow, Space, ZIndex } from '../../Theme';

interface OverlayProps {
  Label: string;
  OverlayName: string;
  OnClose: () => void;
  Children: ReactNode;
  Width?: number;
  Style?: CSSProperties;
}

const BorderWidth = 1;

export function Overlay({ Label, OverlayName, OnClose, Children, Width, Style }: OverlayProps) {
  UseEscapeKey(true, OnClose);

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: ZIndex.Modal,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: Color.Backdrop,
    }}>
      <button
        type="button"
        aria-label={`Close ${Label}`}
        onClick={OnClose}
        style={{
          position: 'absolute',
          inset: 0,
          border: 'none',
          background: 'transparent',
          cursor: 'default',
          padding: 0,
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={Label}
        data-overlay={OverlayName}
        onKeyDown={(Event) => Event.stopPropagation()}
        style={{
          position: 'relative',
          width: Width,
          maxWidth: `calc(100% - ${Space.Xl}px)`,
          background: Color.SurfaceRaised,
          border: `${BorderWidth}px solid ${Color.BorderStrong}`,
          borderRadius: Radius.Xl,
          boxShadow: Shadow.Lg,
          ...Style,
        }}
      >
        {Children}
      </div>
    </div>
  );
}
