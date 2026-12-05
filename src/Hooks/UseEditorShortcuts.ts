import { useEffect } from 'react';
import { UseLatest } from './UseLatest';

export interface EditorShortcutHandlers {
  OnSave: () => void;
  OnSaveAll: () => void;
  OnUndo: () => void;
  OnRedo: () => void;
}

export function UseEditorShortcuts(Handlers: EditorShortcutHandlers): void {
  const Latest = UseLatest(Handlers);

  useEffect(() => {
    const OnKeyDown = (Event: KeyboardEvent) => {
      if (!Event.ctrlKey && !Event.metaKey) return;
      const Key = Event.key.toLowerCase();

      if (Key === 's') {
        if (Event.shiftKey) Latest.current.OnSaveAll();
        else Latest.current.OnSave();
        Event.preventDefault();
      } else if (Key === 'z') {
        if (Event.shiftKey) Latest.current.OnRedo();
        else Latest.current.OnUndo();
        Event.preventDefault();
      } else if (Key === 'y') {
        Latest.current.OnRedo();
        Event.preventDefault();
      }
    };

    window.addEventListener('keydown', OnKeyDown);
    return () => window.removeEventListener('keydown', OnKeyDown);
  }, [Latest]);
}
