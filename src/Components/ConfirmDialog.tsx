import { useEffect, useRef, type CSSProperties } from 'react';
import { Color, Font, Size, Space } from '../Theme';
import { Button } from './Ui/Button';
import { Overlay } from './Ui/Overlay';

type ConfirmTone = 'neutral' | 'warning' | 'error';

interface ConfirmDialogProps {
  Title: string;
  Message: string;
  ConfirmLabel: string;
  CancelLabel?: string;
  AlternativeLabel?: string;
  Tone?: ConfirmTone;
  OnConfirm: () => void;
  OnAlternative?: () => void;
  OnCancel: () => void;
}

const MessageLineHeight = 1.5;
const ButtonGap = Space.Sm;

const ToneStyles: Record<ConfirmTone, CSSProperties> = {
  neutral: { background: Color.White, borderColor: Color.White, color: Color.Background },
  warning: { background: Color.Warning, borderColor: Color.Warning, color: Color.Background },
  error: { background: Color.Error, borderColor: Color.Error, color: Color.White },
};

export function ConfirmDialog({
  Title,
  Message,
  ConfirmLabel,
  CancelLabel = 'Cancel',
  AlternativeLabel,
  Tone = 'neutral',
  OnConfirm,
  OnAlternative,
  OnCancel,
}: ConfirmDialogProps) {
  const ConfirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    ConfirmRef.current?.focus();
  }, []);

  return (
    <Overlay
      Label={Title}
      OverlayName="confirm-dialog"
      OnClose={OnCancel}
      Width={Size.DialogWidth}
      Style={{
        padding: Space.Xl,
        display: 'flex',
        flexDirection: 'column',
        gap: Space.Md,
      }}
      Children={<>
        <span style={{ fontSize: Font.SizeMd, fontWeight: Font.WeightSemiBold, color: Color.Text }}>
          {Title}
        </span>
        <span style={{ fontSize: Font.SizeSm, color: Color.TextMuted, lineHeight: MessageLineHeight }}>
          {Message}
        </span>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: ButtonGap }}>
          <Button Children={CancelLabel} OnClick={OnCancel} Height={Size.ButtonMd} />
          {AlternativeLabel && OnAlternative && (
            <Button Children={AlternativeLabel} OnClick={OnAlternative} Height={Size.ButtonMd} />
          )}
          <Button
            Children={ConfirmLabel}
            OnClick={OnConfirm}
            Height={Size.ButtonMd}
            ButtonRef={ConfirmRef}
            Style={ToneStyles[Tone]}
          />
        </div>
      </>}
    />
  );
}
