import { useEffect, useRef, useState } from 'react';
import { UseInteractionState } from './Hooks/UseInteractionState';
import { useAppStore } from './Store/AppStore';
import { Color, Font, Size, Space, Transition } from './Theme';
import type { TabName } from './Types';
import { PaletteSelectionProvider, usePaletteSelection } from './Components/PaletteSelectionContext';
import { ColorEditorTab } from './Components/ColorEditorTab';
import { RawTextTab } from './Components/RawTextTab';
import { SavedColorsPalette } from './Components/SavedColorsPalette';
import { SettingsDialog } from './Components/SettingsDialog';
import { SharedColorsTab } from './Components/SharedColorsTab';
import { Sidebar } from './Components/Sidebar';
import { ToastContainer } from './Components/ToastContainer';

const TabLabels: Record<TabName, string> = {
  ColorEditor: 'Color Editor',
  SharedColors: 'Shared Colors',
  RawText: 'Raw Text',
};

const TabOrder: TabName[] = ['ColorEditor', 'SharedColors', 'RawText'];

const BorderWidth = 1;
const IndicatorHeight = 2;
const IndicatorBottomOffset = -1;
const TabHorizontalPadding = 20;
const PaletteStripMinHeight = Size.HeaderHeight;
const SkeletonRowCount = 5;
const SkeletonGap = Space.Sm;
const TabLetterSpacing = '0.01em';

export function App() {
  return (
    <PaletteSelectionProvider Children={<AppShell />} />
  );
}

function AppShell() {
  const RestoreConfig = useAppStore((State) => State.RestoreConfig);
  const ActiveTab = useAppStore((State) => State.ActiveTab);
  const SetActiveTab = useAppStore((State) => State.SetActiveTab);
  const IsSettingsOpen = useAppStore((State) => State.IsSettingsOpen);
  const CloseSettings = useAppStore((State) => State.CloseSettings);
  const [IsRestoring, SetRestoring] = useState(true);
  const TabRefs = useRef<Partial<Record<TabName, HTMLButtonElement | null>>>({});
  const [Indicator, SetIndicator] = useState({ Left: 0, Width: 0, IsReady: false });

  useEffect(() => {
    let IsMounted = true;
    const Restore = async () => {
      try {
        await RestoreConfig();
      } finally {
        if (IsMounted) SetRestoring(false);
      }
    };
    void Restore();
    return () => { IsMounted = false; };
  }, [RestoreConfig]);

  const UpdateIndicator = () => {
    const Button = TabRefs.current[ActiveTab];
    if (Button) SetIndicator({ Left: Button.offsetLeft, Width: Button.offsetWidth, IsReady: true });
  };

  useEffect(UpdateIndicator, [ActiveTab]);

  useEffect(() => {
    const Parent = TabRefs.current[ActiveTab]?.parentElement;
    if (!Parent) return;
    const Observer = new ResizeObserver(UpdateIndicator);
    Observer.observe(Parent);
    return () => Observer.disconnect();
  }, [ActiveTab]);

  const IsPaletteVisible = ActiveTab !== 'RawText';

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      background: Color.Background,
      overflow: 'hidden',
    }}>
      <Sidebar />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <div style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          background: Color.Surface,
          borderBottom: `${BorderWidth}px solid ${Color.Border}`,
          height: Size.TabBarHeight,
          padding: `0 ${Space.Xl}px`,
          flexShrink: 0,
          position: 'relative',
        }}>
          <div style={{ display: 'flex', position: 'relative' }}>
            {TabOrder.map((Tab) => (
              <TabButton
                key={Tab}
                Label={TabLabels[Tab]}
                IsActive={ActiveTab === Tab}
                OnClick={() => SetActiveTab(Tab)}
                ButtonRef={(Element) => { TabRefs.current[Tab] = Element; }}
              />
            ))}
            {Indicator.IsReady && (
              <div style={{
                position: 'absolute',
                bottom: IndicatorBottomOffset,
                left: Indicator.Left,
                width: Indicator.Width,
                height: IndicatorHeight,
                background: Color.Text,
                transition: Transition.Gradual,
                pointerEvents: 'none',
              }} />
            )}
          </div>
        </div>

        {IsRestoring ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: SkeletonGap, padding: Space.Xl }}>
            {Array.from({ length: SkeletonRowCount }, (_, Index) => (
              <div key={Index} style={{
                height: Size.RowHeight,
                borderRadius: Size.SwatchOverlay,
                background: Index % 2 === 0 ? Color.SurfaceRaised : Color.SurfaceActive,
              }} />
            ))}
          </div>
        ) : (
          <>
            {IsPaletteVisible && (
              <div style={{
                padding: `${Space.Md}px ${Space.Xl}px`,
                display: 'flex',
                alignItems: 'flex-start',
                gap: Space.Md,
                flexShrink: 0,
                borderBottom: `${BorderWidth}px solid ${Color.Border}`,
                minHeight: PaletteStripMinHeight,
              }}>
                <PaletteStrip />
              </div>
            )}

            <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {ActiveTab === 'ColorEditor' && <ColorEditorTab />}
              {ActiveTab === 'SharedColors' && <SharedColorsTab />}
              {ActiveTab === 'RawText' && <RawTextTab />}
            </div>
          </>
        )}
      </div>

      {IsSettingsOpen && <SettingsDialog OnClose={CloseSettings} />}
      <ToastContainer />
    </div>
  );
}

function PaletteStrip() {
  const { ApplyColor } = usePaletteSelection();
  return <SavedColorsPalette OnColorSelect={ApplyColor} />;
}

interface TabButtonProps {
  Label: string;
  IsActive: boolean;
  OnClick: () => void;
  ButtonRef: (Element: HTMLButtonElement | null) => void;
}

function TabButton({ Label, IsActive, OnClick, ButtonRef }: TabButtonProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      ref={ButtonRef}
      type="button"
      aria-pressed={IsActive}
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        height: Size.TabBarHeight,
        padding: `0 ${TabHorizontalPadding}px`,
        border: 'none',
        background: 'transparent',
        color: IsActive ? Color.Text : IsHovered ? Color.TextMuted : Color.TextFaint,
        fontSize: Font.SizeBase,
        fontWeight: IsActive ? Font.WeightMedium : Font.WeightRegular,
        fontFamily: Font.Sans,
        cursor: 'pointer',
        transition: Transition.Quick,
        whiteSpace: 'nowrap',
        letterSpacing: TabLetterSpacing,
        marginBottom: IndicatorBottomOffset,
        position: 'relative',
        boxShadow: IsFocused ? `inset 0 ${IndicatorHeight}px 0 0 ${Color.BorderStrong}` : 'none',
      }}
    >
      {Label}
    </button>
  );
}
