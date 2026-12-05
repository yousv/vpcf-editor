import { UseInteractionState } from '../../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Space, Transition } from '../../Theme';

interface UnsavedBarProps {
  Count: number;
  Noun: string;
  OnDiscard?: () => void;
}

const BarHeight = 34;
const DotSize = 6;
const DotGap = 8;
const BackgroundAlpha = '0B';
const BorderAlpha = '28';
const DiscardPadding = '2px 8px';
const BorderWidth = 1;

export function UnsavedBar({ Count, Noun, OnDiscard }: UnsavedBarProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  if (Count === 0) return null;

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: `0 ${Space.Xl}px`,
      height: BarHeight,
      flexShrink: 0,
      background: `${Color.Unsaved}${BackgroundAlpha}`,
      borderBottom: `${BorderWidth}px solid ${Color.Unsaved}${BorderAlpha}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: DotGap }}>
        <div style={{
          width: DotSize,
          height: DotSize,
          borderRadius: '50%',
          background: Color.Unsaved,
          flexShrink: 0,
        }} />
        <span style={{
          fontSize: Font.SizeXs,
          color: Color.Unsaved,
          fontWeight: Font.WeightMedium,
        }}>
          {Count} unsaved {Noun}{Count !== 1 ? 's' : ''}
        </span>
      </div>
      {OnDiscard && (
        <button
          type="button"
          onClick={OnDiscard}
          {...InteractionHandlers}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: Font.SizeXs,
            color: IsHovered ? Color.TextMuted : Color.TextFaint,
            padding: DiscardPadding,
            borderRadius: Radius.Sm,
            transition: Transition.Quick,
            boxShadow: IsFocused ? Shadow.Focus : 'none',
          }}
        >
          Discard
        </button>
      )}
    </div>
  );
}
