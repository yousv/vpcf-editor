import { useEffect, useState } from 'react';
import { NormalizeHex, SafeHex } from '../Utils/ColorUtils';

interface UseHexDraftOptions {
  CurrentHex: string;
  OnChange?: (Hex: string) => void;
  OnCommit?: (Hex: string) => void;
}

export interface HexDraftState {
  Draft: string;
  PreviewHex: string;
  ErrorMessage: string | null;
  HandleDraftChange: (Value: string) => void;
  CommitDraft: () => void;
  ResetDraft: () => void;
}

export function UseHexDraft({ CurrentHex, OnChange, OnCommit }: UseHexDraftOptions): HexDraftState {
  const [Draft, SetDraft] = useState(() => SafeHex(CurrentHex).toUpperCase());
  const [ErrorMessage, SetErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    SetDraft(SafeHex(CurrentHex).toUpperCase());
    SetErrorMessage(null);
  }, [CurrentHex]);

  const HandleDraftChange = (Value: string) => {
    const Candidate = Value.startsWith('#') ? Value : `#${Value}`;
    SetDraft(Candidate);
    SetErrorMessage(null);
    const Normalized = NormalizeHex(Candidate);
    if (Normalized) OnChange?.(Normalized.toUpperCase());
  };

  const CommitDraft = () => {
    const Normalized = NormalizeHex(Draft);
    if (!Normalized) {
      SetErrorMessage('Enter a valid hex color');
      return;
    }
    const FinalHex = Normalized.toUpperCase();
    SetDraft(FinalHex);
    SetErrorMessage(null);
    OnChange?.(FinalHex);
    OnCommit?.(FinalHex);
  };

  const ResetDraft = () => {
    SetDraft(SafeHex(CurrentHex).toUpperCase());
    SetErrorMessage(null);
  };

  return {
    Draft,
    PreviewHex: NormalizeHex(Draft) ?? SafeHex(CurrentHex),
    ErrorMessage,
    HandleDraftChange,
    CommitDraft,
    ResetDraft,
  };
}
