import { useEffect } from 'react';
import { UseLatest } from './UseLatest';

const OverlayStack: symbol[] = [];

export function UseEscapeKey(IsEnabled: boolean, Handler: () => void): void {
  const HandlerRef = UseLatest(Handler);

  useEffect(() => {
    if (!IsEnabled) return;
    const Token = Symbol('overlay');
    OverlayStack.push(Token);

    const HandleKeyDown = (Event: KeyboardEvent) => {
      if (Event.key !== 'Escape') return;
      if (OverlayStack[OverlayStack.length - 1] !== Token) return;
      Event.stopPropagation();
      HandlerRef.current();
    };

    document.addEventListener('keydown', HandleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', HandleKeyDown, true);
      const TokenIndex = OverlayStack.indexOf(Token);
      if (TokenIndex >= 0) OverlayStack.splice(TokenIndex, 1);
    };
  }, [HandlerRef, IsEnabled]);
}
