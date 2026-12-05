import { useEffect, type RefObject } from 'react';
import { UseEscapeKey } from './UseEscapeKey';
import { UseLatest } from './UseLatest';

export function UseDismissablePopover(
  IsOpen: boolean,
  OnClose: () => void,
  PopupRef: RefObject<HTMLElement | null>,
  TriggerRef: RefObject<HTMLElement | null>
): void {
  const OnCloseRef = UseLatest(OnClose);

  UseEscapeKey(IsOpen, () => OnCloseRef.current());

  useEffect(() => {
    if (!IsOpen) return;

    const HandleMouseDown = (Event: MouseEvent) => {
      const Target = Event.target as Node;
      if (PopupRef.current?.contains(Target)) return;
      if (TriggerRef.current?.contains(Target)) return;
      OnCloseRef.current();
    };

    document.addEventListener('mousedown', HandleMouseDown, true);
    return () => document.removeEventListener('mousedown', HandleMouseDown, true);
  }, [IsOpen, OnCloseRef, PopupRef, TriggerRef]);
}
