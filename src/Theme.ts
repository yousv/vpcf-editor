export const Color = {
  Background:      '#000000',
  Surface:         '#0a0a0a',
  SurfaceRaised:   '#111111',
  SurfaceActive:   '#181818',
  SurfaceHigh:     '#222222',
  Border:          '#222222',
  BorderStrong:    '#333333',
  Text:            '#ededed',
  TextMuted:       '#666666',
  TextFaint:       '#3d3d3d',
  White:           '#ffffff',
  Success:         '#22c55e',
  Warning:         '#f59e0b',
  Error:           '#ef4444',
  ErrorDark:       '#dc2626',
  Backdrop:        'rgba(0,0,0,0.72)',
  Unsaved:         '#f59e0b',
} as const;

export const Font = {
  Sans:           "'Geist', 'Inter', system-ui, sans-serif",
  Mono:            "'Geist Mono', 'JetBrains Mono', 'Fira Code', monospace",
  SizeXs:         13,
  SizeSm:         14,
  SizeBase:       16,
  SizeMd:         17,
  SizeLg:         20,
  SizeXl:         22,
  WeightRegular:  400,
  WeightMedium:   500,
  WeightSemiBold: 600,
} as const;

export const Space = {
  Xs:  5,
  Sm:  7,
  Md:  12,
  Lg:  17,
  Xl:  24,
} as const;

export const Radius = {
  Sm:   4,
  Md:   6,
  Lg:   8,
  Xl:   12,
  Full: 9999,
} as const;

export const Size = {
  SidebarMinWidth:     288,
  SidebarMaxWidth:     624,
  SidebarDefaultWidth: 336,

  TabBarHeight:    53,
  BottomBarHeight: 67,
  HeaderHeight:    58,
  RowHeight:       55,

  ButtonXs:  29,
  ButtonSm:  36,
  ButtonMd:  41,
  ButtonLg:  46,

  InputHeight:   38,
  InputHeightSm: 34,

  SwatchSm:  29,
  SwatchMd:  38,
  SwatchLg:  48,
  SwatchOverlay: 14,

  PopupWidth:  280,
  PopupHeight: 280,
  MenuWidth:   160,
  MenuRowHeight: 32,

  ToastMaxWidth: 380,
  DialogWidth:   500,
  HistoryWidth:  340,
  HistoryMaxHeight: 520,
} as const;

export const Transition = {
  Quick:    'all 0.08s ease',
  Standard: 'all 0.14s ease',
  Gradual:  'all 0.22s ease',
} as const;

export const Shadow = {
  Sm:    '0 1px 2px rgba(0,0,0,0.5)',
  Md:    '0 4px 16px rgba(0,0,0,0.6)',
  Lg:    '0 8px 40px rgba(0,0,0,0.7)',
  Focus: '0 0 0 2px rgba(237,237,237,0.28)',
} as const;

export const ZIndex = {
  Base:         1,
  Content:      10,
  Popup:        20,
  Panel:        30,
  Modal:        40,
  ContextMenu:  50,
  Toast:        60,
} as const;
