import { useEffect, useRef } from 'react';
import { UseHexDraft } from '../Hooks/UseHexDraft';
import { FocusDelayMilliseconds } from '../Constants';
import { Color, Font, Radius, Size, Space } from '../Theme';
import { Button } from './Ui/Button';
import { ColorInput } from './Ui/ColorInput';
import { Input } from './Ui/Input';
import { Overlay } from './Ui/Overlay';

interface ColorEditOverlayProps {
  Hex: string;
  OnApply: (Hex: string) => void;
  OnCancel: () => void;
}

const ColorPickerSize = Size.DialogWidth - Size.PopupWidth;
const PreviewSize = Size.ButtonLg;
const FieldHeight = Size.ButtonLg;

const HexDraftMaxLength = 7;
const BorderWidth = 1;
const ColorInputInset = -Space.Sm;
const OverlayGap = Space.Md;

export function ColorEditOverlay({ Hex, OnApply, OnCancel }: ColorEditOverlayProps) {
  const InputRef = useRef<HTMLInputElement>(null);
  const { Draft, PreviewHex, ErrorMessage, HandleDraftChange, CommitDraft } = UseHexDraft({
    CurrentHex: Hex,
    OnCommit: OnApply,
  });

  useEffect(() => {
    const FocusTimer = window.setTimeout(() => {
      InputRef.current?.focus();
      InputRef.current?.select();
    }, FocusDelayMilliseconds);
    return () => window.clearTimeout(FocusTimer);
  }, []);

  return (
    <Overlay
      Label="Edit color"
      OverlayName="color-edit"
      OnClose={OnCancel}
      Style={{
        borderRadius: Radius.Lg,
        padding: Space.Xl,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: OverlayGap,
      }}
      Children={<>
        <div style={{ width: ColorPickerSize, height: ColorPickerSize, borderRadius: Radius.Md, overflow: 'hidden' }}>
          <ColorInput
            Value={PreviewHex}
            OnChange={HandleDraftChange}
            AriaLabel="Native color picker"
            Style={{
              position: 'relative',
              top: ColorInputInset,
              left: ColorInputInset,
              width: `calc(100% - ${ColorInputInset * 2}px)`,
              height: `calc(100% - ${ColorInputInset * 2}px)`,
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm, width: '100%' }}>
          <div style={{
            width: PreviewSize,
            height: PreviewSize,
            borderRadius: Radius.Md,
            background: PreviewHex,
            border: `${BorderWidth}px solid ${Color.Border}`,
            flexShrink: 0,
          }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Input
              Value={Draft}
              OnChange={HandleDraftChange}
              MaxLength={HexDraftMaxLength}
              Height={FieldHeight}
              HasMonospaceFont
              AriaLabel="Hex color value"
              InputRef={InputRef}
              Style={{
                background: Color.Surface,
                padding: `0 ${Space.Sm}px`,
                borderColor: ErrorMessage ? Color.Error : undefined,
              }}
              OnKeyDown={(Event) => {
                Event.stopPropagation();
                if (Event.key === 'Enter') CommitDraft();
              }}
            />
            {ErrorMessage && (
              <span style={{ fontSize: Font.SizeXs, color: Color.Error }}>{ErrorMessage}</span>
            )}
          </div>
          <Button
            Children="Apply"
            OnClick={CommitDraft}
            Height={FieldHeight}
            Variant="primary"
            Style={{ padding: `0 ${Space.Md + Space.Sm}px` }}
          />
        </div>
      </>}
    />
  );
}
