export function NormalizeHex(Value: string): string | null {
  const Trimmed = Value.trim().replace(/^#/, '');
  if (Trimmed.length === 3 && /^[0-9a-fA-F]{3}$/.test(Trimmed)) {
    return `#${Trimmed.split('').map((Digit) => Digit + Digit).join('').toUpperCase()}`;
  }
  if (Trimmed.length === 6 && /^[0-9a-fA-F]{6}$/.test(Trimmed)) {
    return `#${Trimmed.toUpperCase()}`;
  }
  return null;
}

export function SafeHex(Value: string): string {
  return NormalizeHex(Value) ?? '#000000';
}

export function IsValidHex(Value: string): boolean {
  return NormalizeHex(Value) !== null;
}

export function RgbToHex(RgbChannels: number[]): string {
  const Channels = [0, 1, 2].map((Index) => {
    const Channel = RgbChannels[Index] ?? 0;
    return Math.min(255, Math.max(0, Math.round(Channel))).toString(16).padStart(2, '0');
  });
  return `#${Channels.join('').toUpperCase()}`;
}

export function HexToRgb(HexValue: string): number[] | null {
  const Normalized = NormalizeHex(HexValue);
  if (!Normalized) return null;
  return [0, 2, 4].map((Offset) => parseInt(Normalized.slice(Offset + 1, Offset + 3), 16));
}

export function ParseColorString(RawValue: string): number[] {
  const Parts = RawValue.replace(/[\[\]]/g, '').split(/[,\s]+/).filter(Boolean);
  return Parts.slice(0, 4).map((Part) => {
    const Parsed = parseFloat(Part);
    return Number.isFinite(Parsed) ? Math.min(255, Math.max(0, Math.round(Parsed))) : 0;
  });
}
