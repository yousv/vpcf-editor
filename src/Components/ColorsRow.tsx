import { useState, type MouseEvent } from 'react';
import { Color, Font, Radius, Size, Space } from '../Theme';
import type { ColorPalette } from '../Types';
import { SafeHex } from '../Utils/ColorUtils';
import { PickerButton } from './Ui/PickerButton';
import { Swatch } from './Ui/Swatch';

interface ColorsRowProps {
  Palette: ColorPalette;
  OnColorSelect: (Hex: string) => void;
  OnAddColor: (Hex: string) => void;
  OnMoveColor: (From: number, To: number) => void;
  OnColorContextMenu: (Event: MouseEvent<HTMLDivElement>, Index: number, Hex: string) => void;
}

const RowGap = Space.Xs;
const RowMinHeight = Size.ButtonSm;
const DragOutlineWidth = 2;
const DragOutlineOffset = 3;

export function ColorsRow({
  Palette,
  OnColorSelect,
  OnAddColor,
  OnMoveColor,
  OnColorContextMenu,
}: ColorsRowProps) {
  const [DragFrom, SetDragFrom] = useState<number | null>(null);
  const [DragOver, SetDragOver] = useState<number | null>(null);

  const HandleDrop = (Index: number) => {
    if (DragFrom !== null && DragFrom !== Index) OnMoveColor(DragFrom, Index);
    SetDragFrom(null);
    SetDragOver(null);
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: RowGap,
      overflowX: 'auto',
      paddingBottom: Space.Xs - 3,
      paddingTop: Space.Xs - 3,
      minHeight: RowMinHeight,
    }}>
      {Palette.colors.length === 0 && (
        <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint }}>
          Right-click palette to manage
        </span>
      )}

      {Palette.colors.map((Hex, Index) => (
        <div
          key={`${Hex}-${Index}`}
          draggable
          onDragStart={() => SetDragFrom(Index)}
          onDragOver={(Event) => { Event.preventDefault(); SetDragOver(Index); }}
          onDrop={(Event) => { Event.preventDefault(); HandleDrop(Index); }}
          onDragEnd={() => { SetDragFrom(null); SetDragOver(null); }}
          onContextMenu={(Event) => OnColorContextMenu(Event, Index, Hex)}
          style={{
            flexShrink: 0,
            cursor: 'grab',
            outline: DragOver === Index && DragFrom !== Index
              ? `${DragOutlineWidth}px dashed ${Color.BorderStrong}`
              : 'none',
            outlineOffset: DragOutlineOffset,
            borderRadius: Radius.Md,
          }}
        >
          <Swatch
            HexColor={Hex.toLowerCase()}
            Size={Size.SwatchSm}
            OnClick={() => OnColorSelect(Hex)}
            Title={Hex}
          />
        </div>
      ))}

      <PickerButton
        CurrentHex={SafeHex(Color.TextMuted)}
        OnCommit={(Hex) => OnAddColor(Hex)}
        ButtonSize={Size.SwatchSm}
        AriaLabel="Add color to palette"
      />
    </div>
  );
}
