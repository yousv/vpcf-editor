import { useEffect, useRef, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type Ref } from 'react';
import { useAppStore } from '../Store/AppStore';
import { useFilteredFiles } from '../Hooks/UseFilteredFiles';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Size, Space, Transition } from '../Theme';
import { TauriCommands } from '../Utils/TauriCommands';
import { ColorlessPopup } from './ColorlessPopup';
import { Button } from './Ui/Button';
import { CloseIcon, FolderIcon } from './Ui/Icons';
import { Input } from './Ui/Input';
import { EmptyState } from './Ui/EmptyState';

const ResizeHandleWidth = 4;
const UnsavedDotSize = 7;
const UnsavedDotMargin = 9;
const ItemPaddingVertical = 8;
const ItemBorderWidth = 2;
const SkeletonRowCount = 6;
const SkeletonIconSize = 32;
const FolderIconSize = 15;
const FolderDisplayGap = 7;
const HeaderBottomPadding = Space.Md;
const FolderLetterSpacing = '0.08em';
const BorderWidth = 1;
const FolderStrokeWidth = 1.5;
const FileNameLineHeight = 1.4;
const SettingsButtonPadding = `0 ${Space.Sm}px`;
const ResizeStep = Space.Md;

export function Sidebar() {
  const LoadedFiles = useAppStore((State) => State.LoadedFiles);
  const SelectedFilename = useAppStore((State) => State.SelectedFilename);
  const SetSelectedFilename = useAppStore((State) => State.SetSelectedFilename);
  const SidebarWidth = useAppStore((State) => State.SidebarWidth);
  const SetSidebarWidth = useAppStore((State) => State.SetSidebarWidth);
  const FileSearchQuery = useAppStore((State) => State.FileSearchQuery);
  const SetFileSearchQuery = useAppStore((State) => State.SetFileSearchQuery);
  const IsLoadingFolder = useAppStore((State) => State.IsLoadingFolder);
  const FileEditorStates = useAppStore((State) => State.FileEditorStates);
  const Config = useAppStore((State) => State.Config);
  const ColorlessFiles = useAppStore((State) => State.ColorlessFiles);
  const NavigateFile = useAppStore((State) => State.NavigateFile);
  const OpenFolder = useAppStore((State) => State.OpenFolder);
  const CloseFolder = useAppStore((State) => State.CloseFolder);
  const PushToast = useAppStore((State) => State.PushToast);
  const OpenSettings = useAppStore((State) => State.OpenSettings);
  const FilteredFiles = useFilteredFiles();

  const IsDragging = useRef(false);
  const DragStartX = useRef(0);
  const DragStartWidth = useRef(SidebarWidth);
  const SelectedItemRef = useRef<HTMLButtonElement>(null);

  const FolderDisplayName = Config.folderPath
    ? Config.folderPath.split(/[\\/]/).filter(Boolean).pop() ?? 'Files'
    : null;

  useEffect(() => {
    SelectedItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [SelectedFilename]);

  useEffect(() => {
    const HandleMove = (Event: MouseEvent) => {
      if (!IsDragging.current) return;
      SetSidebarWidth(DragStartWidth.current + Event.clientX - DragStartX.current);
    };
    const HandleUp = () => { IsDragging.current = false; };
    window.addEventListener('mousemove', HandleMove);
    window.addEventListener('mouseup', HandleUp);
    return () => {
      window.removeEventListener('mousemove', HandleMove);
      window.removeEventListener('mouseup', HandleUp);
    };
  }, [SetSidebarWidth]);

  const HandleLoadFolder = async () => {
    try {
      const ChosenPath = await TauriCommands.OpenFolderDialog();
      if (!ChosenPath) return;
      await OpenFolder(ChosenPath);
    } catch (ErrorValue) {
      PushToast('error', `Could not open folder: ${String(ErrorValue)}`);
    }
  };

  const HandleCloseFolder = async () => {
    try {
      await CloseFolder();
      PushToast('info', 'Folder closed');
    } catch (ErrorValue) {
      PushToast('error', `Could not close folder: ${String(ErrorValue)}`);
    }
  };

  const HandleListKeyDown = (Event: KeyboardEvent<HTMLDivElement>) => {
    if (Event.key === 'ArrowDown') { Event.preventDefault(); NavigateFile(1); }
    if (Event.key === 'ArrowUp') { Event.preventDefault(); NavigateFile(-1); }
  };

  const HandleResizeStart = (Event: ReactMouseEvent<HTMLButtonElement>) => {
    IsDragging.current = true;
    DragStartX.current = Event.clientX;
    DragStartWidth.current = SidebarWidth;
    Event.preventDefault();
  };

  const HasFolder = LoadedFiles.length > 0 || IsLoadingFolder;

  return (
    <div style={{ display: 'flex', height: '100%', flexShrink: 0 }}>
      <div style={{
        width: SidebarWidth,
        display: 'flex',
        flexDirection: 'column',
        background: Color.Surface,
        height: '100%',
        overflow: 'hidden',
        flexShrink: 0,
        borderRight: `${BorderWidth}px solid ${Color.Border}`,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: `${Space.Lg}px ${Space.Lg}px ${HeaderBottomPadding}px`,
          flexShrink: 0,
          gap: Space.Sm,
        }}>
          <FolderHeaderButton
            FolderPath={Config.folderPath}
            FolderDisplayName={FolderDisplayName}
            FileCount={FilteredFiles.length}
            OnClick={() => void HandleLoadFolder()}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: Space.Xs, flexShrink: 0 }}>
            {ColorlessFiles.length > 0 && <ColorlessPopup Filenames={ColorlessFiles} />}
            <SettingsButton OnClick={OpenSettings} />
          </div>
        </div>

        {!HasFolder ? (
          <EmptyState
            Message="No folder open"
            Icon={
              <svg width={SkeletonIconSize} height={SkeletonIconSize} viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path d="M4 8h10l4 4h10v16H4V8z" stroke={Color.TextFaint} strokeWidth={FolderStrokeWidth} strokeLinejoin="round" />
              </svg>
            }
            Action={<Button Children="Open Folder" Variant="primary" Height={Size.ButtonMd} OnClick={() => void HandleLoadFolder()} />}
          />
        ) : (
          <>
            <div style={{ padding: `0 ${Space.Md}px ${Space.Sm}px`, flexShrink: 0 }}>
              <Input
                Value={FileSearchQuery}
                OnChange={SetFileSearchQuery}
                Placeholder="Filter files…"
                Height={Size.ButtonSm}
              />
            </div>

            <div
              tabIndex={0}
              role="listbox"
              aria-label="Loaded files"
              onKeyDown={HandleListKeyDown}
              style={{ flex: 1, overflowY: 'auto', outline: 'none' }}
            >
              {IsLoadingFolder ? (
                Array.from({ length: SkeletonRowCount }, (_, Index) => (
                  <div key={Index} style={{
                    height: Size.RowHeight,
                    margin: `${Space.Xs}px ${Space.Sm}px`,
                    borderRadius: Radius.Md,
                    background: Index % 2 === 0 ? Color.SurfaceRaised : Color.SurfaceActive,
                  }} />
                ))
              ) : FilteredFiles.length === 0 ? (
                <div style={{ padding: Space.Lg, color: Color.TextFaint, fontSize: Font.SizeSm, textAlign: 'center' }}>
                  No files match
                </div>
              ) : (
                FilteredFiles.map((File) => {
                  const IsSelected = File.filename === SelectedFilename;
                  const HasUnsaved = Object.keys(FileEditorStates[File.filename]?.pendingChanges ?? {}).length > 0;
                  return (
                    <SidebarFileItem
                      key={File.filename}
                      Filename={File.filename}
                      IsSelected={IsSelected}
                      HasUnsaved={HasUnsaved}
                      ItemRef={IsSelected ? SelectedItemRef : undefined}
                      OnClick={() => SetSelectedFilename(File.filename)}
                    />
                  );
                })
              )}
            </div>

            <div style={{ borderTop: `${BorderWidth}px solid ${Color.Border}`, flexShrink: 0 }} />
            <div style={{ padding: `${Space.Sm}px ${Space.Md}px`, flexShrink: 0, display: 'flex', gap: Space.Sm }}>
              <Button
                Children={<><FolderIcon Size={FolderIconSize} /> Change Folder</>}
                Variant="ghost"
                Height={Size.ButtonSm}
                Width="100%"
                OnClick={() => void HandleLoadFolder()}
                Style={{ justifyContent: 'flex-start', paddingLeft: Space.Md, flex: 1 }}
              />
              <CloseFolderButton OnClick={() => void HandleCloseFolder()} />
            </div>
          </>
        )}
      </div>

      <ResizeHandle
        OnResizeStart={HandleResizeStart}
        OnKeyDown={(Event) => {
          if (Event.key === 'ArrowLeft') { Event.preventDefault(); SetSidebarWidth(SidebarWidth - ResizeStep); }
          if (Event.key === 'ArrowRight') { Event.preventDefault(); SetSidebarWidth(SidebarWidth + ResizeStep); }
        }}
      />
    </div>
  );
}

interface FolderHeaderButtonProps {
  FolderPath: string | null;
  FolderDisplayName: string | null;
  FileCount: number;
  OnClick: () => void;
}

function FolderHeaderButton({ FolderPath, FolderDisplayName, FileCount, OnClick }: FolderHeaderButtonProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      title={FolderPath ?? 'No folder'}
      aria-label="Change folder"
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: FolderDisplayGap,
        minWidth: 0,
        flex: 1,
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: 0,
        textAlign: 'left',
        borderRadius: Radius.Sm,
        opacity: IsHovered ? 0.8 : 1,
        boxShadow: IsFocused ? `0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
      }}
    >
      <FolderIcon Size={FolderIconSize} />
      <span style={{
        fontSize: Font.SizeXs,
        fontWeight: Font.WeightSemiBold,
        color: FolderDisplayName ? Color.TextMuted : Color.TextFaint,
        letterSpacing: FolderLetterSpacing,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>
        {FolderDisplayName ?? 'No Folder'}
      </span>
      {FileCount > 0 && (
        <span style={{ fontSize: Font.SizeXs, color: Color.TextFaint, flexShrink: 0 }}>
          {FileCount}
        </span>
      )}
    </button>
  );
}

function SettingsButton({ OnClick }: { OnClick: () => void }) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      aria-label="Open settings"
      title="Settings"
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        height: Size.ButtonSm,
        padding: SettingsButtonPadding,
        background: IsHovered ? Color.SurfaceActive : 'none',
        border: `${BorderWidth}px solid transparent`,
        borderRadius: Radius.Md,
        color: IsHovered ? Color.Text : Color.TextMuted,
        fontSize: Font.SizeXs,
        cursor: 'pointer',
        transition: Transition.Quick,
        boxShadow: IsFocused ? `0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
      }}
    >
      Settings
    </button>
  );
}

interface SidebarFileItemProps {
  Filename: string;
  IsSelected: boolean;
  HasUnsaved: boolean;
  ItemRef?: Ref<HTMLButtonElement>;
  OnClick: () => void;
}

function SidebarFileItem({ Filename, IsSelected, HasUnsaved, ItemRef, OnClick }: SidebarFileItemProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      ref={ItemRef}
      type="button"
      role="option"
      aria-selected={IsSelected}
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        padding: `${ItemPaddingVertical}px ${Space.Lg}px`,
        cursor: 'pointer',
        background: IsSelected ? Color.SurfaceActive : IsHovered ? Color.SurfaceRaised : 'transparent',
        border: 'none',
        borderLeft: `${ItemBorderWidth}px solid ${IsSelected ? Color.Text : 'transparent'}`,
        textAlign: 'left',
        transition: Transition.Quick,
        boxShadow: IsFocused ? `inset 0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
      }}
    >
      <span style={{
        fontSize: Font.SizeSm,
        fontFamily: Font.Mono,
        color: IsSelected ? Color.Text : Color.TextMuted,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        flex: 1,
        lineHeight: FileNameLineHeight,
        transition: Transition.Quick,
      }}>
        {Filename}
      </span>
      {HasUnsaved && (
        <span
          title="Unsaved changes"
          style={{
            marginLeft: UnsavedDotMargin,
            width: UnsavedDotSize,
            height: UnsavedDotSize,
            borderRadius: '50%',
            background: Color.Unsaved,
            flexShrink: 0,
          }}
        />
      )}
    </button>
  );
}

function CloseFolderButton({ OnClick }: { OnClick: () => void }) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      title="Close folder"
      aria-label="Close folder"
      onClick={OnClick}
      {...InteractionHandlers}
      style={{
        height: Size.ButtonSm,
        width: Size.ButtonSm,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: IsHovered ? Color.SurfaceActive : 'none',
        border: `${BorderWidth}px solid transparent`,
        borderRadius: Radius.Md,
        cursor: 'pointer',
        color: IsHovered ? Color.Error : Color.TextFaint,
        flexShrink: 0,
        padding: 0,
        transition: Transition.Quick,
        boxShadow: IsFocused ? `0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
      }}
    >
      <CloseIcon Size={Size.SwatchOverlay} />
    </button>
  );
}

interface ResizeHandleProps {
  OnResizeStart: (Event: ReactMouseEvent<HTMLButtonElement>) => void;
  OnKeyDown: (Event: KeyboardEvent<HTMLButtonElement>) => void;
}

function ResizeHandle({ OnResizeStart, OnKeyDown }: ResizeHandleProps) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      aria-label="Resize sidebar"
      title="Drag to resize"
      {...InteractionHandlers}
      onMouseDown={OnResizeStart}
      onKeyDown={OnKeyDown}
      style={{
        width: ResizeHandleWidth,
        cursor: 'ew-resize',
        background: IsHovered ? Color.Border : 'transparent',
        border: 'none',
        padding: 0,
        flexShrink: 0,
        transition: Transition.Quick,
        boxShadow: IsFocused ? `inset 0 0 0 ${BorderWidth}px ${Color.BorderStrong}` : 'none',
      }}
    />
  );
}
