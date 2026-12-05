import { useMemo, useState } from 'react';
import { useAppStore } from '../Store/AppStore';
import { UseEscapeKey } from '../Hooks/UseEscapeKey';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition, ZIndex } from '../Theme';
import type { HistoryAction, HistoryEntry } from '../Types';
import { ConfirmDialog } from './ConfirmDialog';
import { CloseIcon } from './Ui/Icons';

interface HistoryPanelProps {
  IsOpen: boolean;
  OnClose: () => void;
}

interface HistoryGroup {
  Date: string;
  Items: HistoryEntry[];
}

const ActionLabels: Record<HistoryAction, string> = {
  edit: 'Edit',
  revert: 'Revert',
  save: 'Save',
  save_all: 'Save All',
  apply_shared: 'Apply Shared',
  undo: 'Undo',
  redo: 'Redo',
};

const ActionColors: Record<HistoryAction, string> = {
  edit: Color.Text,
  revert: Color.TextMuted,
  save: Color.Success,
  save_all: Color.Success,
  apply_shared: Color.Warning,
  undo: Color.TextFaint,
  redo: Color.TextFaint,
};

const BorderWidth = 1;
const PanelTopRadius = Radius.Lg;
const RowGap = 10;
const RowPaddingVertical = 8;
const LabelFontSize = 10;
const TimestampFontSize = 11;
const SwatchSize = 12;
const SwatchRadius = 3;
const ArrowSize = 10;
const CloseButtonSize = 24;
const ClearPadding = '2px 6px';
const ActionBackgroundAlpha = '18';
const ActionBorderAlpha = '30';
const PanelShadow = Shadow.Lg;
const PanelTransition = Transition.Gradual;
const CloseIconSize = 12;
const RowLabelTopOffset = 2;
const ActionPaddingVertical = 1;
const ActionPaddingHorizontal = 7;
const ActionPillRadius = Radius.Full;
const SwatchGroupGap = 5;
const SectionLetterSpacing = '0.07em';
const ArrowStrokeWidth = 1.2;

function FormatTimestamp(Timestamp: number): string {
  return new Date(Timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function GroupByDate(Entries: HistoryEntry[]): HistoryGroup[] {
  const Groups = new Map<string, HistoryEntry[]>();
  Entries.forEach((Entry) => {
    const Key = new Date(Entry.timestamp).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const Existing = Groups.get(Key);
    if (Existing) Existing.push(Entry);
    else Groups.set(Key, [Entry]);
  });
  return Array.from(Groups.entries()).map(([DateKey, Items]) => ({ Date: DateKey, Items }));
}

export function HistoryPanel({ IsOpen, OnClose }: HistoryPanelProps) {
  const HistoryEntries = useAppStore((State) => State.HistoryEntries);
  const ClearHistory = useAppStore((State) => State.ClearHistory);
  const [IsConfirmOpen, SetConfirmOpen] = useState(false);
  const Groups = useMemo(() => GroupByDate(HistoryEntries), [HistoryEntries]);

  UseEscapeKey(IsOpen && !IsConfirmOpen, OnClose);

  return (
    <>
      <div
        data-overlay="history"
        style={{
          position: 'absolute',
          bottom: Size.BottomBarHeight,
          right: 0,
          width: Size.HistoryWidth,
          maxHeight: Size.HistoryMaxHeight,
          background: Color.SurfaceRaised,
          border: `${BorderWidth}px solid ${Color.BorderStrong}`,
          borderRadius: `${PanelTopRadius}px ${PanelTopRadius}px 0 0`,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: PanelShadow,
          transform: IsOpen ? 'translateY(0)' : 'translateY(110%)',
          opacity: IsOpen ? 1 : 0,
          transition: PanelTransition,
          pointerEvents: IsOpen ? 'all' : 'none',
          zIndex: ZIndex.Panel,
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: `${Space.Md}px ${Space.Lg}px`,
          borderBottom: `${BorderWidth}px solid ${Color.Border}`,
          flexShrink: 0,
        }}>
          <span style={{ fontSize: Font.SizeSm, fontWeight: Font.WeightSemiBold, color: Color.Text }}>
            Edit History
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm }}>
            {HistoryEntries.length > 0 && (
              <ClearHistoryButton OnClick={() => SetConfirmOpen(true)} />
            )}
            <CloseHistoryButton OnClick={OnClose} />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {HistoryEntries.length === 0 ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: Size.HeaderHeight,
              color: Color.TextFaint,
              fontSize: Font.SizeXs,
            }}>
              No history yet
            </div>
          ) : (
            Groups.map((Group) => (
              <div key={Group.Date}>
                <div style={{
                  padding: `${Space.Sm}px ${Space.Lg}px`,
                  fontSize: Font.SizeXs,
                  color: Color.TextFaint,
                  fontWeight: Font.WeightSemiBold,
                  letterSpacing: SectionLetterSpacing,
                  borderBottom: `${BorderWidth}px solid ${Color.Border}`,
                  background: Color.Surface,
                }}>
                  {Group.Date}
                </div>
                {Group.Items.map((Entry) => <HistoryRow key={Entry.id} Entry={Entry} />)}
              </div>
            ))
          )}
        </div>
      </div>

      {IsConfirmOpen && (
        <ConfirmDialog
          Title="Clear history"
          Message="Remove all edit history entries for this folder? This cannot be undone."
          ConfirmLabel="Clear history"
          Tone="error"
          OnConfirm={() => { ClearHistory(); SetConfirmOpen(false); }}
          OnCancel={() => SetConfirmOpen(false)}
        />
      )}
    </>
  );
}

function ClearHistoryButton({ OnClick }: { OnClick: () => void }) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        fontSize: Font.SizeXs,
        color: IsHovered ? Color.Error : Color.TextFaint,
        padding: ClearPadding,
        borderRadius: Radius.Sm,
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      Clear
    </button>
  );
}

function CloseHistoryButton({ OnClick }: { OnClick: () => void }) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      onClick={OnClick}
      aria-label="Close history"
      title="Close history"
      {...InteractionHandlers}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: IsHovered ? Color.Text : Color.TextMuted,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: CloseButtonSize,
        height: CloseButtonSize,
        borderRadius: Radius.Sm,
        padding: 0,
        transition: Transition.Quick,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      <CloseIcon Size={CloseIconSize} />
    </button>
  );
}

function HistoryRow({ Entry }: { Entry: HistoryEntry }) {
  const LabelColor = ActionColors[Entry.action];
  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: RowGap,
      padding: `${RowPaddingVertical}px ${Space.Lg}px`,
      borderBottom: `${BorderWidth}px solid ${Color.Border}`,
    }}>
      <div style={{ flexShrink: 0, marginTop: RowLabelTopOffset }}>
        <span style={{
          display: 'inline-block',
          fontSize: LabelFontSize,
          fontWeight: Font.WeightSemiBold,
          color: LabelColor,
          background: `${LabelColor}${ActionBackgroundAlpha}`,
          border: `${BorderWidth}px solid ${LabelColor}${ActionBorderAlpha}`,
          borderRadius: ActionPillRadius,
          padding: `${ActionPaddingVertical}px ${ActionPaddingHorizontal}px`,
          whiteSpace: 'nowrap',
          letterSpacing: '0.04em',
        }}>
          {ActionLabels[Entry.action]}
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm, flexWrap: 'wrap' }}>
          {Entry.oldHex && Entry.newHex && (
            <div style={{ display: 'flex', alignItems: 'center', gap: SwatchGroupGap }}>
              <span style={{
                width: SwatchSize,
                height: SwatchSize,
                borderRadius: SwatchRadius,
                background: Entry.oldHex.toLowerCase(),
                border: `${BorderWidth}px solid ${Color.Border}`,
                display: 'inline-block',
                flexShrink: 0,
              }} />
              <svg width={ArrowSize} height={ArrowSize} viewBox="0 0 10 10" fill="none" style={{ color: Color.TextFaint, flexShrink: 0 }}>
                <path d="M2 5h6M6 3l2 2-2 2" stroke="currentColor" strokeWidth={ArrowStrokeWidth} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span style={{
                width: SwatchSize,
                height: SwatchSize,
                borderRadius: SwatchRadius,
                background: Entry.newHex.toLowerCase(),
                border: `${BorderWidth}px solid ${Color.Border}`,
                display: 'inline-block',
                flexShrink: 0,
              }} />
            </div>
          )}
          {Entry.fieldName && (
            <span style={{
              fontSize: Font.SizeXs,
              color: Color.TextMuted,
              fontFamily: Font.Mono,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {Entry.fieldName}
            </span>
          )}
        </div>
        {Entry.filename && (
          <div style={{
            fontSize: Font.SizeXs,
            color: Color.TextFaint,
            fontFamily: Font.Mono,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            marginTop: RowLabelTopOffset,
          }}>
            {Entry.filename}
          </div>
        )}
        <div style={{ fontSize: TimestampFontSize, color: Color.TextFaint, marginTop: RowLabelTopOffset }}>
          {FormatTimestamp(Entry.timestamp)}
        </div>
      </div>
    </div>
  );
}
