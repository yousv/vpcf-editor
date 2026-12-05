import { describe, expect, it } from 'vitest';
import { FindMatches, ReplaceMatchAt, ReplaceMatches } from './FindReplaceUtils';

describe('FindMatches', () => {
  it('finds case insensitive matches with their ranges', () => {
    const Content = 'Red red RED';
    const Matches = FindMatches(Content, 'red');
    expect(Matches).toHaveLength(3);
    expect(Matches.map((Match) => Match.Start)).toEqual([0, 4, 8]);
  });

  it('escapes regular expression characters', () => {
    expect(FindMatches('a.b a.b aXb', 'a.b')).toHaveLength(2);
  });

  it('returns nothing for an empty query', () => {
    expect(FindMatches('anything', '')).toEqual([]);
  });
});

describe('ReplaceMatches', () => {
  it('replaces every case variant and agrees with the match count', () => {
    const Content = 'Red red';
    expect(FindMatches(Content, 'red')).toHaveLength(2);
    const Result = ReplaceMatches(Content, 'red', 'blue');
    expect(Result.Count).toBe(2);
    expect(Result.Content).toBe('blue blue');
  });

  it('inserts the replacement literally', () => {
    expect(ReplaceMatches('a.b', 'a.b', '$&').Content).toBe('$&');
  });
});

describe('ReplaceMatchAt', () => {
  it('replaces a single recorded range', () => {
    const Content = 'Red red';
    const Match = FindMatches(Content, 'red')[1];
    expect(ReplaceMatchAt(Content, Match, 'blue')).toBe('Red blue');
  });
});
