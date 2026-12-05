import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';

type PaletteHandler = (Hex: string) => void;

interface PaletteSelectionContextValue {
  ApplyColor: (Hex: string) => void;
  RegisterHandler: (Handler: PaletteHandler) => () => void;
}

const PaletteSelectionContext = createContext<PaletteSelectionContextValue | null>(null);

export function PaletteSelectionProvider({ Children }: { Children: ReactNode }) {
  const HandlerRef = useRef<PaletteHandler | null>(null);

  const ApplyColor = useCallback((Hex: string) => {
    HandlerRef.current?.(Hex);
  }, []);

  const RegisterHandler = useCallback((Handler: PaletteHandler) => {
    HandlerRef.current = Handler;
    return () => {
      if (HandlerRef.current === Handler) HandlerRef.current = null;
    };
  }, []);

  const Value = useMemo<PaletteSelectionContextValue>(
    () => ({ ApplyColor, RegisterHandler }),
    [ApplyColor, RegisterHandler]
  );

  return (
    <PaletteSelectionContext.Provider value={Value}>
      {Children}
    </PaletteSelectionContext.Provider>
  );
}

export function usePaletteSelection(): PaletteSelectionContextValue {
  const Context = useContext(PaletteSelectionContext);
  if (!Context) throw new Error('usePaletteSelection must be used inside PaletteSelectionProvider');
  return Context;
}
