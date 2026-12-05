import { useEffect } from 'react';
import { UseLatest } from './UseLatest';

const EditableTargetSelector = 'input, textarea, select, [contenteditable="true"]';

export function UseFileNavigation(NavigateFile: (Direction: 1 | -1) => void): void {
  const NavigateFileRef = UseLatest(NavigateFile);

  useEffect(() => {
    const HandleKeyDown = (Event: KeyboardEvent) => {
      if (Event.ctrlKey || Event.metaKey || Event.altKey) return;
      const Target = Event.target as HTMLElement | null;
      if (Target?.closest(EditableTargetSelector)) return;
      if (Event.key === 'ArrowDown') {
        Event.preventDefault();
        NavigateFileRef.current(1);
      } else if (Event.key === 'ArrowUp') {
        Event.preventDefault();
        NavigateFileRef.current(-1);
      }
    };

    window.addEventListener('keydown', HandleKeyDown);
    return () => window.removeEventListener('keydown', HandleKeyDown);
  }, [NavigateFileRef]);
}
