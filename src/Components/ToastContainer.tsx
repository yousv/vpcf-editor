import type { ReactNode } from 'react';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { useAppStore } from '../Store/AppStore';
import { Color, Font, Radius, Shadow, Size, Space, ZIndex } from '../Theme';
import type { Toast, ToastType } from '../Types';
import { CheckIcon, CloseIcon, RefreshIcon, WarningIcon } from './Ui/Icons';

const ToastIconSize = 14;
const DismissButtonSize = 20;
const DismissIconSize = 11;
const AccentBarWidth = 3;
const ToastLineHeight = 1.4;
const BorderWidth = 1;

const ToastIcons: Record<ToastType, ReactNode> = {
  success: <CheckIcon Size={ToastIconSize} />,
  error: <CloseIcon Size={ToastIconSize} />,
  warning: <WarningIcon Size={ToastIconSize} />,
  info: <RefreshIcon Size={ToastIconSize} />,
};

const AccentColors: Record<ToastType, string> = {
  success: Color.Success,
  error: Color.Error,
  warning: Color.Warning,
  info: Color.TextMuted,
};

function ToastItem({ ToastEntry }: { ToastEntry: Toast }) {
  const DismissToast = useAppStore((State) => State.DismissToast);
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: Space.Md,
      padding: `${Space.Md}px ${Space.Lg}px`,
      background: Color.SurfaceRaised,
      border: `${BorderWidth}px solid ${Color.Border}`,
      borderLeft: `${AccentBarWidth}px solid ${AccentColors[ToastEntry.type]}`,
      borderRadius: Radius.Lg,
      boxShadow: Shadow.Md,
      maxWidth: Size.ToastMaxWidth,
      pointerEvents: 'auto',
    }}>
      <div style={{ flexShrink: 0, color: AccentColors[ToastEntry.type] }}>
        {ToastIcons[ToastEntry.type]}
      </div>
      <span style={{
        flex: 1,
        fontSize: Font.SizeSm,
        color: Color.Text,
        lineHeight: ToastLineHeight,
        wordBreak: 'break-word',
      }}>
        {ToastEntry.message}
      </span>
      <button
        type="button"
        aria-label="Dismiss notification"
        title="Dismiss"
        onClick={() => DismissToast(ToastEntry.id)}
        {...InteractionHandlers}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: IsHovered ? Color.Text : Color.TextFaint,
          padding: 0,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: DismissButtonSize,
          height: DismissButtonSize,
          borderRadius: Radius.Sm,
          boxShadow: IsFocused ? Shadow.Focus : 'none',
        }}
      >
        <CloseIcon Size={DismissIconSize} />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const Toasts = useAppStore((State) => State.Toasts);

  return (
    <div style={{
      position: 'fixed',
      bottom: Space.Xl,
      right: Space.Xl,
      display: 'flex',
      flexDirection: 'column',
      gap: Space.Sm,
      zIndex: ZIndex.Toast,
      pointerEvents: 'none',
    }}>
      {Toasts.map((ToastEntry) => (
        <ToastItem key={ToastEntry.id} ToastEntry={ToastEntry} />
      ))}
    </div>
  );
}
