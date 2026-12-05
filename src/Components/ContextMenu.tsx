import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { UseEscapeKey } from '../Hooks/UseEscapeKey';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition, ZIndex } from '../Theme';

interface ContextMenuItem {
  Label: string;
  OnClick: () => void;
  IsDangerous?: boolean;
}

interface ContextMenuProps {
  X: number;
  Y: number;
  Items: ContextMenuItem[];
  OnClose: () => void;
}

const MenuVerticalPadding = 4;
const MenuHorizontalPadding = 12;
const BorderWidth = 1;

function ContextMenuRow({
  Item,
  RowRef,
  OnSelect,
}: {
  Item: ContextMenuItem;
  RowRef: (Element: HTMLButtonElement | null) => void;
  OnSelect: () => void;
}) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      ref={RowRef}
      type="button"
      role="menuitem"
      onClick={OnSelect}
      {...InteractionHandlers}
      style={{
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        padding: `0 ${MenuHorizontalPadding}px`,
        height: Size.MenuRowHeight,
        border: 'none',
        background: IsHovered ? Color.SurfaceActive : 'transparent',
        color: Item.IsDangerous ? Color.Error : Color.Text,
        fontSize: Font.SizeSm,
        textAlign: 'left',
        cursor: 'pointer',
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      {Item.Label}
    </button>
  );
}

export function ContextMenu({ X, Y, Items, OnClose }: ContextMenuProps) {
  const MenuRef = useRef<HTMLDivElement>(null);
  const ItemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  UseEscapeKey(true, OnClose);

  useEffect(() => {
    ItemRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    const HandleMouseDown = (Event: MouseEvent) => {
      if (MenuRef.current && !MenuRef.current.contains(Event.target as Node)) OnClose();
    };
    document.addEventListener('mousedown', HandleMouseDown, true);
    return () => document.removeEventListener('mousedown', HandleMouseDown, true);
  }, [OnClose]);

  useEffect(() => {
    const HandleKeyDown = (Event: KeyboardEvent) => {
      if (Event.key !== 'ArrowDown' && Event.key !== 'ArrowUp') return;
      Event.preventDefault();
      Event.stopPropagation();
      const Direction = Event.key === 'ArrowDown' ? 1 : -1;
      const CurrentIndex = ItemRefs.current.findIndex((Element) => Element === document.activeElement);
      const NextIndex = (CurrentIndex + Direction + Items.length) % Items.length;
      ItemRefs.current[NextIndex]?.focus();
    };
    document.addEventListener('keydown', HandleKeyDown, true);
    return () => document.removeEventListener('keydown', HandleKeyDown, true);
  }, [Items.length]);

  const MenuHeight = Items.length * Size.MenuRowHeight + MenuVerticalPadding * 2;
  const AdjustedX = Math.max(
    Space.Xs,
    X + Size.MenuWidth > window.innerWidth ? X - Size.MenuWidth : X
  );
  const AdjustedY = Math.max(
    Space.Xs,
    Y + MenuHeight > window.innerHeight ? Y - MenuHeight : Y
  );

  return createPortal(
    <div
      ref={MenuRef}
      data-overlay="context-menu"
      role="menu"
      onKeyDown={(Event) => Event.stopPropagation()}
      style={{
        position: 'fixed',
        top: AdjustedY,
        left: AdjustedX,
        zIndex: ZIndex.ContextMenu,
        background: Color.SurfaceRaised,
        border: `${BorderWidth}px solid ${Color.BorderStrong}`,
        borderRadius: Radius.Lg,
        padding: `${MenuVerticalPadding}px 0`,
        minWidth: Size.MenuWidth,
        boxShadow: Shadow.Lg,
      }}
    >
      {Items.map((Item, Index) => (
        <ContextMenuRow
          key={Item.Label}
          Item={Item}
          RowRef={(Element) => { ItemRefs.current[Index] = Element; }}
          OnSelect={() => { Item.OnClick(); OnClose(); }}
        />
      ))}
    </div>,
    document.body
  );
}
