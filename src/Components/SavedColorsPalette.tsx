import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { FocusDelayMilliseconds } from '../Constants';
import { usePalettes } from '../Hooks/UsePalettes';
import { Color, Font, Size, Space } from '../Theme';
import { ColorEditOverlay } from './ColorEditOverlay';
import { ColorsRow } from './ColorsRow';
import { ContextMenu } from './ContextMenu';
import { PaletteChip } from './PaletteChip';
import { Button } from './Ui/Button';
import { CopyIcon, PlusIcon, TrashIcon } from './Ui/Icons';
import { IconButton } from './Ui/IconButton';

interface SavedColorsPaletteProps {
  OnColorSelect: (Hex: string) => void;
}

interface ColorMenuState {
  X: number;
  Y: number;
  PaletteId: string;
  ColorIndex: number;
  Hex: string;
}

interface PaletteMenuState {
  X: number;
  Y: number;
  PaletteId: string;
}

interface ColorEditTarget {
  PaletteId: string;
  ColorIndex: number;
  Hex: string;
}


const NewPaletteButtonPadding = '0 10px';
const BorderWidth = 1;
const EmptyPaletteLabel = 'No palettes';

export function SavedColorsPalette({ OnColorSelect }: SavedColorsPaletteProps) {
  const PushToast = useAppStore((State) => State.PushToast);
  const {
    Palettes,
    CreatePalette,
    RenamePalette,
    DeletePalette,
    MovePalette,
    AddColor,
    UpdateColor,
    DeleteColor,
    MoveColor,
  } = usePalettes();
  const [ExpandedId, SetExpandedId] = useState<string | null>(null);
  const [ColorMenu, SetColorMenu] = useState<ColorMenuState | null>(null);
  const [PaletteMenu, SetPaletteMenu] = useState<PaletteMenuState | null>(null);
  const [EditingPaletteId, SetEditingPaletteId] = useState<string | null>(null);
  const [EditNameValue, SetEditNameValue] = useState('');
  const [EditColorTarget, SetEditColorTarget] = useState<ColorEditTarget | null>(null);
  const EditNameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!EditingPaletteId) return;
    const FocusTimer = window.setTimeout(() => {
      EditNameRef.current?.focus();
      EditNameRef.current?.select();
    }, FocusDelayMilliseconds);
    return () => window.clearTimeout(FocusTimer);
  }, [EditingPaletteId]);

  const Expanded = Palettes.find((Palette) => Palette.id === ExpandedId) ?? null;

  const HandleDeletePalette = (PaletteId: string) => {
    DeletePalette(PaletteId);
    if (ExpandedId === PaletteId) SetExpandedId(null);
  };

  const HandleCommitName = (PaletteId: string) => {
    const Trimmed = EditNameValue.trim();
    if (Trimmed) RenamePalette(PaletteId, Trimmed);
    SetEditingPaletteId(null);
  };

  const HandleStartRename = (PaletteId: string) => {
    const Palette = Palettes.find((Entry) => Entry.id === PaletteId);
    if (!Palette) return;
    SetExpandedId(PaletteId);
    SetEditNameValue(Palette.name);
    SetEditingPaletteId(PaletteId);
  };

  const HandleCopyHex = async (Hex: string) => {
    try {
      await navigator.clipboard.writeText(Hex);
      PushToast('success', `Copied ${Hex}`);
    } catch (ErrorValue) {
      PushToast('error', `Could not copy hex: ${String(ErrorValue)}`);
    }
  };

  const HandleCopyPaletteColors = async () => {
    if (!Expanded) return;
    try {
      await navigator.clipboard.writeText(Expanded.colors.join('\n'));
      PushToast('success', `Copied ${Expanded.colors.length} color${Expanded.colors.length !== 1 ? 's' : ''}`);
    } catch (ErrorValue) {
      PushToast('error', `Could not copy colors: ${String(ErrorValue)}`);
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: Space.Sm, minWidth: 0, overflow: 'hidden' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: Space.Sm,
        overflowX: 'auto',
        paddingBottom: Space.Xs - 3,
      }}>
        {Palettes.length === 0 && (
          <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint, whiteSpace: 'nowrap' }}>
            {EmptyPaletteLabel}
          </span>
        )}

        {Palettes.map((Palette) => (
          <PaletteChip
            key={Palette.id}
            Palette={Palette}
            IsExpanded={ExpandedId === Palette.id}
            IsEditing={EditingPaletteId === Palette.id}
            EditNameValue={EditNameValue}
            EditNameRef={EditNameRef}
            OnToggle={() => SetExpandedId((Current) => Current === Palette.id ? null : Palette.id)}
            OnContextMenu={(Event) => {
              Event.preventDefault();
              Event.stopPropagation();
              SetPaletteMenu({ X: Event.clientX, Y: Event.clientY, PaletteId: Palette.id });
            }}
            OnEditNameChange={SetEditNameValue}
            OnEditNameCommit={() => HandleCommitName(Palette.id)}
          />
        ))}

        <Button
          Children={<><PlusIcon Size={Size.SwatchOverlay} /> New Palette</>}
          Height={Size.ButtonXs}
          OnClick={CreatePalette}
          Title="Create palette"
          Style={{
            padding: NewPaletteButtonPadding,
            border: `${BorderWidth}px dashed ${Color.BorderStrong}`,
            background: 'transparent',
            color: Color.TextFaint,
          }}
        />

        {Expanded && (
          <>
            <IconButton
              Children={<CopyIcon Size={Size.SwatchOverlay} />}
              OnClick={() => void HandleCopyPaletteColors()}
              Title="Copy palette colors"
              Size={Size.ButtonXs}
            />
            <IconButton
              Children={<TrashIcon Size={Size.SwatchOverlay} />}
              OnClick={() => HandleDeletePalette(Expanded.id)}
              Title="Delete palette"
              Size={Size.ButtonXs}
            />
          </>
        )}
      </div>

      {Expanded && (
        <ColorsRow
          Palette={Expanded}
          OnColorSelect={OnColorSelect}
          OnAddColor={(Hex) => AddColor(Expanded.id, Hex)}
          OnMoveColor={(From, To) => MoveColor(Expanded.id, From, To)}
          OnColorContextMenu={(Event, ColorIndex, Hex) => {
            Event.preventDefault();
            Event.stopPropagation();
            SetColorMenu({ X: Event.clientX, Y: Event.clientY, PaletteId: Expanded.id, ColorIndex, Hex });
          }}
        />
      )}

      {EditColorTarget && (
        <ColorEditOverlay
          Hex={EditColorTarget.Hex}
          OnApply={(Hex) => {
            UpdateColor(EditColorTarget.PaletteId, EditColorTarget.ColorIndex, Hex);
            SetEditColorTarget(null);
          }}
          OnCancel={() => SetEditColorTarget(null)}
        />
      )}

      {ColorMenu && (
        <ContextMenu
          X={ColorMenu.X}
          Y={ColorMenu.Y}
          Items={[
            {
              Label: 'Edit Color',
              OnClick: () => SetEditColorTarget({
                PaletteId: ColorMenu.PaletteId,
                ColorIndex: ColorMenu.ColorIndex,
                Hex: ColorMenu.Hex,
              }),
            },
            { Label: 'Copy Hex', OnClick: () => void HandleCopyHex(ColorMenu.Hex) },
            {
              Label: 'Move Left',
              OnClick: () => MoveColor(ColorMenu.PaletteId, ColorMenu.ColorIndex, ColorMenu.ColorIndex - 1),
            },
            {
              Label: 'Move Right',
              OnClick: () => MoveColor(ColorMenu.PaletteId, ColorMenu.ColorIndex, ColorMenu.ColorIndex + 1),
            },
            {
              Label: 'Delete Color',
              IsDangerous: true,
              OnClick: () => DeleteColor(ColorMenu.PaletteId, ColorMenu.ColorIndex),
            },
          ]}
          OnClose={() => SetColorMenu(null)}
        />
      )}

      {PaletteMenu && (
        <ContextMenu
          X={PaletteMenu.X}
          Y={PaletteMenu.Y}
          Items={[
            { Label: 'Rename', OnClick: () => HandleStartRename(PaletteMenu.PaletteId) },
            ...(Palettes.findIndex((Palette) => Palette.id === PaletteMenu.PaletteId) > 0
              ? [{ Label: 'Move Left', OnClick: () => MovePalette(PaletteMenu.PaletteId, -1 as const) }]
              : []),
            ...(Palettes.findIndex((Palette) => Palette.id === PaletteMenu.PaletteId) < Palettes.length - 1
              ? [{ Label: 'Move Right', OnClick: () => MovePalette(PaletteMenu.PaletteId, 1 as const) }]
              : []),
            {
              Label: 'Delete Palette',
              IsDangerous: true,
              OnClick: () => HandleDeletePalette(PaletteMenu.PaletteId),
            },
          ]}
          OnClose={() => SetPaletteMenu(null)}
        />
      )}
    </div>
  );
}
