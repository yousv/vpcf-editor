import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { Color, Font, Size, Space } from '../Theme';
import { FindMatches, ReplaceMatches, ReplaceMatchAt } from '../Utils/FindReplaceUtils';
import { Button } from './Ui/Button';
import { ArrowLeftIcon, ArrowRightIcon, SearchIcon } from './Ui/Icons';
import { IconButton } from './Ui/IconButton';
import { Input } from './Ui/Input';

interface FindReplaceBarProps {
  Content: string;
  OnContentChange: (Content: string) => void;
}

const RawTextareaSelector = 'textarea[data-raw-editor]';
const SearchIconSize = Size.SwatchOverlay;
const SearchInputWidth = 200;
const ReplaceInputWidth = 200;
const MatchNavigationButtonSize = Size.ButtonSm;
const ArrowIconSize = 10;
const DefaultLineHeight = Font.SizeSm * 1.7;
const SelectionScrollOffset = 0.5;

export function FindReplaceBar({ Content, OnContentChange }: FindReplaceBarProps) {
  const PushToast = useAppStore((State) => State.PushToast);
  const [Query, SetQuery] = useState('');
  const [Replacement, SetReplacement] = useState('');
  const [ActiveMatchIndex, SetActiveMatchIndex] = useState(0);
  const Matches = useMemo(() => FindMatches(Content, Query), [Content, Query]);
  const HasQuery = Query.trim().length > 0;

  useEffect(() => { SetActiveMatchIndex(0); }, [Query]);

  const ScrollToMatch = (Index: number) => {
    const Textarea = document.querySelector<HTMLTextAreaElement>(RawTextareaSelector);
    const Match = Matches[Index];
    if (!Textarea || !Match) return;
    Textarea.focus();
    Textarea.setSelectionRange(Match.Start, Match.Start + Match.Length);
    const LinesBefore = Content.slice(0, Match.Start).split('\n').length - 1;
    const ComputedLineHeight = parseFloat(getComputedStyle(Textarea).lineHeight) || DefaultLineHeight;
    Textarea.scrollTop = Math.max(0, LinesBefore * ComputedLineHeight - Textarea.clientHeight * SelectionScrollOffset);
  };

  const HandleNavigate = (Direction: 1 | -1) => {
    if (Matches.length === 0) return;
    const NextIndex = (ActiveMatchIndex + Direction + Matches.length) % Matches.length;
    SetActiveMatchIndex(NextIndex);
    ScrollToMatch(NextIndex);
  };

  const HandleReplace = () => {
    const Match = Matches[ActiveMatchIndex];
    if (!Match) return;
    OnContentChange(ReplaceMatchAt(Content, Match, Replacement));
  };

  const HandleReplaceAll = () => {
    const Result = ReplaceMatches(Content, Query, Replacement);
    if (Result.Count === 0) return;
    OnContentChange(Result.Content);
    PushToast('info', `Replaced ${Result.Count} match${Result.Count !== 1 ? 'es' : ''}`);
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm, flex: 1, minWidth: 0 }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <span style={{ position: 'absolute', left: Space.Sm, color: Color.TextFaint, display: 'inline-flex', pointerEvents: 'none' }}>
          <SearchIcon Size={SearchIconSize} />
        </span>
        <Input
          Value={Query}
          OnChange={SetQuery}
          Placeholder="Search in file…"
          Height={Size.InputHeightSm}
          Width={SearchInputWidth}
          AriaLabel="Search in file"
          Style={{ paddingLeft: Space.Xl + Space.Xs }}
        />
      </div>

      {HasQuery && (
        <>
          <Input
            Value={Replacement}
            OnChange={SetReplacement}
            Placeholder="Replace with…"
            AriaLabel="Replacement text"
            Height={Size.InputHeightSm}
            Width={ReplaceInputWidth}
          />
          <span style={{ fontSize: Font.SizeSm, color: Color.TextFaint, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {Matches.length > 0 ? `${ActiveMatchIndex + 1} / ${Matches.length}` : '0 matches'}
          </span>
          {Matches.length > 0 && (
            <>
              <IconButton
                Children={<ArrowLeftIcon Size={ArrowIconSize} />}
                OnClick={() => HandleNavigate(-1)}
                Title="Previous match"
                Size={MatchNavigationButtonSize}
              />
              <IconButton
                Children={<ArrowRightIcon Size={ArrowIconSize} />}
                OnClick={() => HandleNavigate(1)}
                Title="Next match"
                Size={MatchNavigationButtonSize}
              />
            </>
          )}
          <Button Children="Replace" Height={Size.ButtonSm} OnClick={HandleReplace} IsDisabled={Matches.length === 0} />
          <Button Children="Replace All" Height={Size.ButtonSm} OnClick={HandleReplaceAll} IsDisabled={Matches.length === 0} />
        </>
      )}
    </div>
  );
}
