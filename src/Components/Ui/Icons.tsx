import type { ReactNode } from 'react';

interface IconProps {
  Size?: number;
}

const IconDefaultSize = 16;
const IconStrokeWidth = 1.3;
const IconStrokeWidthStrong = 1.5;
const IconStrokeWidthThin = 1.4;

function IconFrame({ Size, Children }: { Size: number; Children: ReactNode }) {
  return (
    <svg
      width={Size}
      height={Size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      {Children}
    </svg>
  );
}

export function SaveIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M2 2h9l3 3v9H2V2z" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
      <path d="M5 2v4h6V2" stroke="currentColor" strokeWidth={IconStrokeWidth} />
      <path d="M5 10h6" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" />
    </>} />
  );
}

export function FolderIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M2 4h5l2 2h5v8H2V4z" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
    </>} />
  );
}

export function CloseIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth={IconStrokeWidthStrong} strokeLinecap="round" />
    </>} />
  );
}

export function UndoIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M6 3L2 7l4 4" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 7h8a4 4 0 0 1 0 8" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" />
    </>} />
  );
}

export function RedoIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M10 3l4 4-4 4" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 7H6a4 4 0 0 0 0 8" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" />
    </>} />
  );
}

export function HistoryIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth={IconStrokeWidth} />
      <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </>} />
  );
}

export function ChevronLeftIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </>} />
  );
}

export function ChevronRightIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </>} />
  );
}

export function CheckIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth={IconStrokeWidthThin} strokeLinecap="round" strokeLinejoin="round" />
    </>} />
  );
}

export function CopyIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M5.5 5.5h8v8h-8z" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
      <path d="M3 10.5V3h7.5" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
    </>} />
  );
}

export function WarningIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M8 1.5L14.5 13h-13L8 1.5z" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
      <path d="M8 5.5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth={IconStrokeWidthThin} strokeLinecap="round" />
    </>} />
  );
}

export function PlusIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth={IconStrokeWidthStrong} strokeLinecap="round" />
    </>} />
  );
}

export function TrashIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M3 4h10M6 4V2.5h4V4" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 4l.6 9h5.8l.6-9" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
      <path d="M6.5 6.5v4M9.5 6.5v4" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" />
    </>} />
  );
}

export function EditIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M11.5 2.5l2 2-8 8-3 1 1-3 8-8z" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
      <path d="M10.5 3.5l2 2" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" />
    </>} />
  );
}

export function ExternalIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M9 2h5v5M14 2L7 9" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 9v5H2V4h5" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinejoin="round" />
    </>} />
  );
}

export function RefreshIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M13 8A5 5 0 1 1 11.5 4.5" stroke="currentColor" strokeWidth={IconStrokeWidthThin} strokeLinecap="round" />
      <path d="M13 2v3h-3" stroke="currentColor" strokeWidth={IconStrokeWidthThin} strokeLinecap="round" strokeLinejoin="round" />
    </>} />
  );
}

export function SearchIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth={IconStrokeWidth} />
      <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" />
    </>} />
  );
}

export function ArrowLeftIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M14 8H2M6 4L2 8l4 4" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </>} />
  );
}

export function ArrowRightIcon({ Size = IconDefaultSize }: IconProps) {
  return (
    <IconFrame Size={Size} Children={<>
      <path d="M2 8h12M10 4l4 4-4 4" stroke="currentColor" strokeWidth={IconStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </>} />
  );
}
