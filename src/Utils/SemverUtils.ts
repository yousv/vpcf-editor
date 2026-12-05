export function CompareSemver(Left: string, Right: string): number {
  const Parse = (Value: string): number[] | null => {
    const Cleaned = Value.trim().replace(/^v/, '').split(/[-+]/)[0];
    const Parts = Cleaned.split('.');
    if (Parts.length !== 3 || Parts.some((Part) => !/^\d+$/.test(Part))) return null;
    return Parts.map((Part) => parseInt(Part, 10));
  };

  const LeftParts = Parse(Left);
  const RightParts = Parse(Right);
  if (!LeftParts || !RightParts) return NaN;

  for (let Index = 0; Index < 3; Index += 1) {
    if (LeftParts[Index] !== RightParts[Index]) {
      return LeftParts[Index] > RightParts[Index] ? 1 : -1;
    }
  }
  return 0;
}
