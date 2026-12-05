import { Color, Radius, Size, Space } from '../../Theme';
import { Swatch } from './Swatch';

interface SwatchPairProps {
  HexColor: string;
  OriginalHex: string;
  IsModified: boolean;
  OverlayBorderColor?: string;
}

const OverlayBorderWidth = 2;

export function SwatchPair({
  HexColor,
  OriginalHex,
  IsModified,
  OverlayBorderColor = Color.SurfaceRaised,
}: SwatchPairProps) {
  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <Swatch HexColor={HexColor} Size={Size.SwatchMd} />
      {IsModified && (
        <div style={{ position: 'absolute', bottom: -Space.Xs, right: -Space.Xs }}>
          <Swatch
            HexColor={OriginalHex}
            Size={Size.SwatchOverlay}
            Title={`Original: ${OriginalHex.toUpperCase()}`}
            Style={{
              border: `${OverlayBorderWidth}px solid ${OverlayBorderColor}`,
              borderRadius: Radius.Sm,
            }}
          />
        </div>
      )}
    </div>
  );
}
