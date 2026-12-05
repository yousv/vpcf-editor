import { useEffect, useRef, useState, type RefObject } from 'react';
import { Space } from '../Theme';

export interface AnchoredPosition {
  Top: number;
  Left: number;
}

export function UseAnchoredPosition(
  AnchorRef: RefObject<HTMLElement>,
  IsOpen: boolean,
  Width: number,
  Height: number
) {
  const [Position, SetPosition] = useState<AnchoredPosition | null>(null);
  const PopupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!IsOpen) {
      SetPosition(null);
      return;
    }

    const Update = () => {
      const Anchor = AnchorRef.current;
      if (!Anchor) return;
      const Bounds = Anchor.getBoundingClientRect();
      const Left = Math.max(Space.Xs, Math.min(Bounds.left, window.innerWidth - Width - Space.Xs));
      const Top = Bounds.bottom + Space.Xs + Height > window.innerHeight
        ? Math.max(Space.Xs, Bounds.top - Height - Space.Xs)
        : Bounds.bottom + Space.Xs;
      SetPosition({ Top: Top, Left: Left });
    };

    Update();
    window.addEventListener('resize', Update);
    window.addEventListener('scroll', Update, true);
    return () => {
      window.removeEventListener('resize', Update);
      window.removeEventListener('scroll', Update, true);
    };
  }, [AnchorRef, Height, IsOpen, Width]);

  return { Position: Position, PopupRef: PopupRef };
}
