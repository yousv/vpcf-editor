export interface TextMatch {
  Start: number;
  Length: number;
}

function EscapeRegExp(Value: string): string {
  return Value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function BuildPattern(Query: string): RegExp | null {
  if (Query.length === 0) return null;
  return new RegExp(EscapeRegExp(Query), 'gi');
}

export function FindMatches(Content: string, Query: string): TextMatch[] {
  const Pattern = BuildPattern(Query);
  if (!Pattern) return [];
  const Matches: TextMatch[] = [];
  let Result: RegExpExecArray | null;
  while ((Result = Pattern.exec(Content)) !== null) {
    Matches.push({ Start: Result.index, Length: Result[0].length });
    if (Result[0].length === 0) Pattern.lastIndex += 1;
  }
  return Matches;
}

export function ReplaceMatches(Content: string, Query: string, Replacement: string): { Content: string; Count: number } {
  const Pattern = BuildPattern(Query);
  if (!Pattern) return { Content, Count: 0 };
  let Count = 0;
  const Updated = Content.replace(Pattern, () => {
    Count += 1;
    return Replacement;
  });
  return { Content: Updated, Count };
}

export function ReplaceMatchAt(
  Content: string,
  Match: TextMatch,
  Replacement: string
): string {
  return Content.slice(0, Match.Start) + Replacement + Content.slice(Match.Start + Match.Length);
}
