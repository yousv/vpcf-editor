import { type MouseEvent, type RefObject } from 'react';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition } from '../Theme';
import type { ColorPalette } from '../Types';
import { ChevronLeftIcon, ChevronRightIcon } from './Ui/Icons';
import { Input } from './Ui/Input';

interface PaletteChipProps {
  Palette: ColorPalette;
  IsExpanded: boolean;
  IsEditing: boolean;
  EditNameValue: string;
  EditNameRef: RefObject<HTMLInputElement>;
  OnToggle: () => void;
  OnContextMenu: (Event: MouseEvent<HTMLDivElement>) => void;
  OnEditNameChange: (Value: string) => void;
  OnEditNameCommit: () => void;
}

const PalettePreviewCount = 4;
const PalettePreviewSwatchSize = Size.SwatchOverlay - 1;
const PalettePreviewGap = 3;
const PaletteNameMaxWidth = Size.MenuWidth - 80;
const ChevronIconSize = 9;
const EditInputWidth = Size.MenuWidth - 70;
const EditInputHeight = Size.SwatchOverlay - 9;
const BorderWidth = 1;
const PreviewBorderWidth = 1;
const EmptyLabelFontSize = 10;

export function PaletteChip({
  Palette,
  IsExpanded,
  IsEditing,
  EditNameValue,
  EditNameRef,
  OnToggle,
  OnContextMenu,
  OnEditNameChange,
  OnEditNameCommit,
}: PaletteChipProps) {
  const { IsHovered, InteractionHandlers: ContainerHandlers } = UseInteractionState();
  const { IsFocused, InteractionHandlers: ButtonHandlers } = UseInteractionState();
  const Preview = Palette.colors.slice(0, PalettePreviewCount);

  return (
    <div
      onMouseEnter={ContainerHandlers.onMouseEnter}
      onMouseLeave={ContainerHandlers.onMouseLeave}
      onContextMenu={OnContextMenu}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Space.Sm,
        height: Size.ButtonXs,
        padding: `0 ${Space.Sm}px`,
        flexShrink: 0,
        background: IsExpanded ? Color.SurfaceActive : IsHovered ? Color.SurfaceRaised : Color.Surface,
        border: `${BorderWidth}px solid ${IsExpanded ? Color.BorderStrong : Color.Border}`,
        borderRadius: Radius.Md,
        transition: Transition.Quick,
      }}
    >
      {IsEditing ? (
        <Input
          Value={EditNameValue}
          OnChange={OnEditNameChange}
          OnBlur={OnEditNameCommit}
          OnKeyDown={(Event) => {
            Event.stopPropagation();
            if (Event.key === 'Enter' || Event.key === 'Escape') OnEditNameCommit();
          }}
          InputRef={EditNameRef}
          Height={EditInputHeight}
          Width={EditInputWidth}
          AriaLabel="Palette name"
          Style={{ background: Color.SurfaceHigh, borderColor: Color.BorderStrong }}
        />
      ) : (
        <button
          type="button"
          aria-label={`Palette ${Palette.name}`}
          aria-expanded={IsExpanded}
          onClick={OnToggle}
          {...ButtonHandlers}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: Space.Sm,
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            color: IsExpanded ? Color.Text : Color.TextMuted,
            borderRadius: Radius.Sm,
            boxShadow: IsFocused ? Shadow.Focus : 'none',
          }}
        >
          <span style={{
            fontSize: Font.SizeXs,
            color: IsExpanded ? Color.Text : Color.TextMuted,
            fontWeight: Font.WeightMedium,
            whiteSpace: 'nowrap',
            maxWidth: PaletteNameMaxWidth,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {Palette.name}
          </span>
          {Preview.length > 0 && (
            <div style={{ display: 'flex', gap: PalettePreviewGap }}>
              {Preview.map((Hex, Index) => (
                <div key={`${Hex}-${Index}`} style={{
                  width: PalettePreviewSwatchSize,
                  height: PalettePreviewSwatchSize,
                  borderRadius: PalettePreviewGap,
                  background: Hex.toLowerCase(),
                  border: `${PreviewBorderWidth}px solid ${Color.Border}`,
                  flexShrink: 0,
                }} />
              ))}
              {Palette.colors.length > PalettePreviewCount && (
                <span style={{ fontSize: EmptyLabelFontSize, color: Color.TextFaint, lineHeight: `${PalettePreviewSwatchSize}px` }}>
                  +{Palette.colors.length - PalettePreviewCount}
                </span>
              )}
            </div>
          )}
          {Palette.colors.length === 0 && (
            <span style={{ fontSize: EmptyLabelFontSize, color: Color.TextFaint }}>empty</span>
          )}
          <span style={{
            display: 'inline-flex',
            color: Color.TextFaint,
            transition: Transition.Quick,
          }}>
            {IsExpanded
              ? <ChevronLeftIcon Size={ChevronIconSize} />
              : <ChevronRightIcon Size={ChevronIconSize} />}
          </span>
        </button>
      )}
    </div>
  );
}
