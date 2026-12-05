import { useEffect, useState } from 'react';
import { RgbToHex } from '../../Utils/ColorUtils';
import { Color, Font, Size } from '../../Theme';
import { Input } from './Input';

interface RgbFieldsProps {
  Rgb: number[];
  OnChange: (Rgb: number[]) => void;
  OnCommit?: (Hex: string) => void;
  OnFocus?: () => void;
  ChannelCount?: number;
}

const RgbChannelCount = 3;
const RgbaChannelCount = 4;
const ChannelLabels = ['R', 'G', 'B', 'A'] as const;
const ChannelMin = 0;
const ChannelMax = 255;
const ChannelInputWidth = 42;
const ChannelMaxLength = 3;
const ChannelGap = 3;
const LabelFontSize = 11;

function ClampChannel(Value: number): number {
  return Math.min(ChannelMax, Math.max(ChannelMin, Value));
}

function ParseChannel(Value: string): number | null {
  const Parsed = parseInt(Value, 10);
  return Number.isFinite(Parsed) ? ClampChannel(Parsed) : null;
}

function BuildValues(Rgb: number[], Count: number): string[] {
  return Array.from({ length: Count }, (_, Index) => String(ClampChannel(Rgb[Index] ?? ChannelMin)));
}

export function RgbFields({
  Rgb,
  OnChange,
  OnCommit,
  OnFocus,
  ChannelCount = RgbChannelCount,
}: RgbFieldsProps) {
  const ChannelLimit = Math.min(ChannelCount, RgbaChannelCount);
  const [Values, SetValues] = useState<string[]>(() => BuildValues(Rgb, ChannelLimit));
  const RgbKey = `${ChannelLimit}:${Rgb.slice(0, ChannelLimit).join('-')}`;

  useEffect(() => {
    SetValues(BuildValues(Rgb, ChannelLimit));
  }, [ChannelLimit, RgbKey]);

  const HandleChange = (Index: number, Value: string) => {
    const NextValues = [...Values];
    NextValues[Index] = Value;
    SetValues(NextValues);
    const ParsedChannels = NextValues.map(ParseChannel);
    if (ParsedChannels.every((Channel): Channel is number => Channel !== null)) {
      OnChange(ParsedChannels);
    }
  };

  const HandleCommit = () => {
    const ParsedChannels = Values.map((Value) => ParseChannel(Value) ?? ChannelMin);
    SetValues(ParsedChannels.map(String));
    OnChange(ParsedChannels);
    OnCommit?.(RgbToHex(ParsedChannels));
  };

  return (
    <div style={{ display: 'flex', gap: ChannelGap, alignItems: 'center', flexShrink: 0 }}>
      {ChannelLabels.slice(0, ChannelLimit).map((Label, Index) => (
        <div key={Label} style={{ display: 'flex', alignItems: 'center', gap: ChannelGap }}>
          <span style={{
            fontSize: LabelFontSize,
            color: Color.TextFaint,
            fontFamily: Font.Mono,
            lineHeight: 1,
          }}>
            {Label}
          </span>
          <Input
            Value={Values[Index] ?? String(ChannelMin)}
            OnChange={(Value) => HandleChange(Index, Value)}
            OnFocus={OnFocus}
            OnBlur={HandleCommit}
            OnKeyDown={(Event) => {
              if (Event.key === 'Enter') HandleCommit();
              Event.stopPropagation();
            }}
            MaxLength={ChannelMaxLength}
            Height={Size.InputHeightSm}
            Width={ChannelInputWidth}
            HasMonospaceFont
            AriaLabel={`${Label} channel`}
            Style={{ textAlign: 'center', padding: 0 }}
          />
        </div>
      ))}
    </div>
  );
}
