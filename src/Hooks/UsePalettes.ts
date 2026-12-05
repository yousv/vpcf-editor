import type { ColorPalette } from '../Types';
import { useAppStore } from '../Store/AppStore';
import { SafeHex } from '../Utils/ColorUtils';

function GenerateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function ApplyPalettes(Update: (Palettes: ColorPalette[]) => ColorPalette[]): void {
  const State = useAppStore.getState();
  void State.PersistConfig({ ...State.Config, palettes: Update(State.Config.palettes) });
}

function UpdatePalette(Palettes: ColorPalette[], PaletteId: string, Update: (Palette: ColorPalette) => ColorPalette): ColorPalette[] {
  return Palettes.map((Palette) => Palette.id === PaletteId ? Update(Palette) : Palette);
}

export function usePalettes() {
  const Palettes = useAppStore((State) => State.Config.palettes);

  const CreatePalette = () => ApplyPalettes((Current) => [
    ...Current,
    { id: GenerateId(), name: `Palette ${Current.length + 1}`, colors: [] },
  ]);

  const RenamePalette = (PaletteId: string, Name: string) =>
    ApplyPalettes((Current) => UpdatePalette(Current, PaletteId, (Palette) => ({ ...Palette, name: Name })));

  const DeletePalette = (PaletteId: string) =>
    ApplyPalettes((Current) => Current.filter((Palette) => Palette.id !== PaletteId));

  const MovePalette = (PaletteId: string, Direction: -1 | 1) =>
    ApplyPalettes((Current) => {
      const Index = Current.findIndex((Palette) => Palette.id === PaletteId);
      const Target = Index + Direction;
      if (Index < 0 || Target < 0 || Target >= Current.length) return Current;
      const Next = [...Current];
      [Next[Index], Next[Target]] = [Next[Target], Next[Index]];
      return Next;
    });

  const AddColor = (PaletteId: string, Hex: string) =>
    ApplyPalettes((Current) => UpdatePalette(Current, PaletteId, (Palette) => ({
      ...Palette, colors: [...Palette.colors, SafeHex(Hex)],
    })));

  const UpdateColor = (PaletteId: string, ColorIndex: number, Hex: string) =>
    ApplyPalettes((Current) => UpdatePalette(Current, PaletteId, (Palette) => ({
      ...Palette,
      colors: Palette.colors.map((Entry, Index) => Index === ColorIndex ? SafeHex(Hex) : Entry),
    })));

  const DeleteColor = (PaletteId: string, ColorIndex: number) =>
    ApplyPalettes((Current) => UpdatePalette(Current, PaletteId, (Palette) => ({
      ...Palette, colors: Palette.colors.filter((_, Index) => Index !== ColorIndex),
    })));

  const MoveColor = (PaletteId: string, From: number, To: number) =>
    ApplyPalettes((Current) => UpdatePalette(Current, PaletteId, (Palette) => {
      if (From === To || From < 0 || To < 0 || From >= Palette.colors.length || To >= Palette.colors.length) return Palette;
      const Colors = [...Palette.colors];
      const [Moved] = Colors.splice(From, 1);
      Colors.splice(To, 0, Moved);
      return { ...Palette, colors: Colors };
    }));

  return {
    Palettes: Palettes,
    CreatePalette: CreatePalette,
    RenamePalette: RenamePalette,
    DeletePalette: DeletePalette,
    MovePalette: MovePalette,
    AddColor: AddColor,
    UpdateColor: UpdateColor,
    DeleteColor: DeleteColor,
    MoveColor: MoveColor,
  };
}
