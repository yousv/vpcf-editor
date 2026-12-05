import { useState } from 'react';
import { Color, Font, Size, Space } from '../Theme';
import { HistoryPanel } from './HistoryPanel';
import { HistoryToggleButton } from './HistoryToggleButton';
import { Button } from './Ui/Button';
import { IconButton } from './Ui/IconButton';
import { RedoIcon, SaveIcon, UndoIcon } from './Ui/Icons';

interface EditorBottomBarProps {
  UnsavedCount: number;
  OnSave: () => void;
  OnSaveAll: () => void;
  OnUndo: () => void;
  OnRedo: () => void;
  CanUndo: boolean;
  CanRedo: boolean;
}

const SaveButtonWidth = 130;
const SaveAllButtonWidth = 140;
const UndoButtonSize = Size.ButtonSm;
const BorderWidth = 1;

export function EditorBottomBar({
  UnsavedCount,
  OnSave,
  OnSaveAll,
  OnUndo,
  OnRedo,
  CanUndo,
  CanRedo,
}: EditorBottomBarProps) {
  const [IsHistoryOpen, SetHistoryOpen] = useState(false);

  return (
    <div style={{
      position: 'relative',
      flexShrink: 0,
      background: Color.Surface,
      borderTop: `${BorderWidth}px solid ${Color.Border}`,
      padding: `0 ${Space.Xl}px`,
      display: 'flex',
      alignItems: 'center',
      gap: Space.Md,
      height: Size.BottomBarHeight,
    }}>
      <Button
        Children={<><SaveIcon Size={Size.SwatchOverlay} /> Save</>}
        Variant="primary"
        Height={Size.ButtonMd}
        Width={SaveButtonWidth}
        OnClick={OnSave}
        IsDisabled={UnsavedCount === 0}
        Title="Save current file"
      />
      <Button
        Children={<><SaveIcon Size={Size.SwatchOverlay} /> Save All</>}
        Height={Size.ButtonMd}
        Width={SaveAllButtonWidth}
        OnClick={OnSaveAll}
        IsDisabled={UnsavedCount === 0}
        Title="Save all files"
      />
      <IconButton
        Children={<UndoIcon Size={Size.SwatchOverlay} />}
        OnClick={OnUndo}
        IsDisabled={!CanUndo}
        Title="Undo"
        Size={UndoButtonSize}
      />
      <IconButton
        Children={<RedoIcon Size={Size.SwatchOverlay} />}
        OnClick={OnRedo}
        IsDisabled={!CanRedo}
        Title="Redo"
        Size={UndoButtonSize}
      />
      <span style={{ fontSize: Font.SizeSm, color: Color.TextFaint, flex: 1 }}>
        {UnsavedCount > 0
          ? `${UnsavedCount} change${UnsavedCount !== 1 ? 's' : ''} pending`
          : 'No unsaved changes'}
      </span>
      <HistoryToggleButton IsOpen={IsHistoryOpen} OnClick={() => SetHistoryOpen((Open) => !Open)} />
      <HistoryPanel IsOpen={IsHistoryOpen} OnClose={() => SetHistoryOpen(false)} />
    </div>
  );
}
