import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { ColorRow } from './ColorRow';
import { ColorEditorTab } from './ColorEditorTab';
import { HistoryPanel } from './HistoryPanel';
import { RawTextTab } from './RawTextTab';
import { PaletteSelectionProvider } from './PaletteSelectionContext';
import { SettingsDialog } from './SettingsDialog';
import { SharedColorCard } from './SharedColorCard';
import { Sidebar } from './Sidebar';
import {
  DefaultConfig, MakeColorField, MakeEditorState, RenderWithStore, ResetAppStoreState,
} from '../Test/RenderHelpers';

const Fields = [
  MakeColorField('m_Color', '255, 0, 0, 1', 0),
  MakeColorField('m_ConstantColor', '0, 128, 255', 1),
];
const EditorState = MakeEditorState(Fields);
const LoadedFiles = [{ filename: 'particle.vpcf', absPath: 'C:/Particles/particle.vpcf', fields: Fields }];

const FolderState = {
  Config: DefaultConfig,
  LoadedFiles,
  SelectedFilename: 'particle.vpcf',
  FileEditorStates: { 'particle.vpcf': EditorState },
  HistoryEntries: [
    { id: '1', timestamp: 1764547200000, action: 'edit' as const, filename: 'particle.vpcf', fieldName: 'm_Color', oldHex: '#000000', newHex: '#FF0000', description: 'Edit m_Color' },
    { id: '2', timestamp: 1764543600000, action: 'save' as const, filename: 'particle.vpcf', description: 'Saved particle.vpcf' },
  ],
};

async function FlushEffects(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('Editor surfaces', () => {
  ResetAppStoreState();

  it('renders the app shell', async () => {
    const { container } = RenderWithStore(<App />, FolderState);
    await FlushEffects();
    expect(container).toMatchSnapshot();
  });

  it('renders the sidebar', () => {
    const { container } = RenderWithStore(<Sidebar />, FolderState);
    expect(container).toMatchSnapshot();
  });

  it('renders the color editor tab', () => {
    const { container } = RenderWithStore(
      <PaletteSelectionProvider Children={<ColorEditorTab />} />,
      FolderState
    );
    expect(container).toMatchSnapshot();
  });

  it('renders the raw text tab', async () => {
    const { container } = RenderWithStore(<RawTextTab />, FolderState);
    await FlushEffects();
    expect(container).toMatchSnapshot();
  });

  it('renders a color row', () => {
    const { container } = RenderWithStore(
      <ColorRow
        FieldIndex={0}
        EditorState={EditorState}
        DisplayMode="hex"
        IsActive
        OnActivate={() => {}}
        OnBeforeEdit={() => {}}
        OnChange={() => {}}
        OnCommit={() => {}}
        OnRevert={() => {}}
      />,
      FolderState
    );
    expect(container).toMatchSnapshot();
  });

  it('renders a shared color card', () => {
    const { container } = RenderWithStore(
      <SharedColorCard
        Group={{ hex: '#FF0000', rgb: [255, 0, 0, 1], fieldNames: ['m_Color'], files: ['particle.vpcf'], count: 1, total: 2 }}
        CardKey="group-1"
        Threshold={30}
        IsActive
        OnActivate={() => {}}
        OnPendingEditChange={() => {}}
        OnNavigateToFile={() => {}}
        OnApplied={() => {}}
        OnToast={() => {}}
      />,
      FolderState
    );
    expect(container).toMatchSnapshot();
  });

  it('renders the open history panel', () => {
    const { container } = RenderWithStore(<HistoryPanel IsOpen OnClose={() => {}} />, FolderState);
    expect(container).toMatchSnapshot();
  });

  it('renders the settings dialog', async () => {
    const { container } = RenderWithStore(<SettingsDialog OnClose={() => {}} />, FolderState);
    await FlushEffects();
    expect(container).toMatchSnapshot();
  });
});
