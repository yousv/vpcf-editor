import { describe, expect, it } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';
import { ContextMenu } from './ContextMenu';
import { ToastContainer } from './ToastContainer';
import { RenderWithStore, ResetAppStoreState } from '../Test/RenderHelpers';

describe('Overlays', () => {
  ResetAppStoreState();

  it('renders a confirm dialog with an alternative action', () => {
    const { baseElement } = RenderWithStore(
      <ConfirmDialog
        Title="File changed on disk"
        Message="particle.vpcf changed since it was loaded."
        ConfirmLabel="Overwrite"
        AlternativeLabel="Reload from disk"
        Tone="warning"
        OnConfirm={() => {}}
        OnAlternative={() => {}}
        OnCancel={() => {}}
      />,
      {}
    );
    expect(baseElement).toMatchSnapshot();
  });

  it('renders a context menu', () => {
    const { baseElement } = RenderWithStore(
      <ContextMenu
        X={40}
        Y={60}
        Items={[
          { Label: 'Edit Color', OnClick: () => {} },
          { Label: 'Delete Color', OnClick: () => {}, IsDangerous: true },
        ]}
        OnClose={() => {}}
      />,
      {}
    );
    expect(baseElement).toMatchSnapshot();
  });

  it('renders toasts for every type', () => {
    const { container } = RenderWithStore(<ToastContainer />, {
      Toasts: [
        { id: '1', type: 'success', message: 'Saved particle.vpcf' },
        { id: '2', type: 'error', message: 'Could not save file' },
        { id: '3', type: 'warning', message: '2 groups failed' },
        { id: '4', type: 'info', message: 'Applied #FF0000' },
      ],
    });
    expect(container).toMatchSnapshot();
  });
});
