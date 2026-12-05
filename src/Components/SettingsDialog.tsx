import { useEffect, useState, type ReactNode } from 'react';
import { getVersion } from '@tauri-apps/api/app';
import { useAppStore } from '../Store/AppStore';
import { UseInteractionState } from '../Hooks/UseInteractionState';
import { Color, Font, Radius, Shadow, Size, Space, Transition } from '../Theme';
import type { ColorDisplayMode } from '../Types';
import { CheckIcon, CloseIcon, ExternalIcon, RefreshIcon, WarningIcon } from './Ui/Icons';
import { CompareSemver } from '../Utils/SemverUtils';
import { TauriCommands } from '../Utils/TauriCommands';
import { Button } from './Ui/Button';
import { Divider } from './Ui/Divider';
import { Overlay } from './Ui/Overlay';

interface SettingsDialogProps {
  OnClose: () => void;
}

type UpdateCheckState = 'idle' | 'checking' | 'up-to-date' | 'available' | 'error';

const ReleasesUrl = 'https://github.com/yousv/vpcf-editor/releases';
const RepositoryUrl = 'https://github.com/yousv/vpcf-editor';
const RepositoryLabel = 'github.com/yousv/vpcf-editor';
const UnknownVersion = 'unknown';
const BorderWidth = 1;
const ToggleGroupPadding = 3;
const ToggleGap = 3;
const ToggleButtonHorizontalPadding = 14;
const ToggleButtonHeight = 28;
const ToggleLetterSpacing = '0.04em';
const SectionLetterSpacing = '0.07em';
const SettingsRowMinHeight = 38;
const UpdateIconSize = 13;
const CloseIconSize = 13;
const SpinAnimation = 'Spin 1s linear infinite';

const UpdateStatusColors: Record<UpdateCheckState, string> = {
  idle: Color.TextFaint,
  checking: Color.TextMuted,
  'up-to-date': Color.Success,
  available: Color.Warning,
  error: Color.Error,
};

export function SettingsDialog({ OnClose }: SettingsDialogProps) {
  const Config = useAppStore((State) => State.Config);
  const PersistConfig = useAppStore((State) => State.PersistConfig);
  const PushToast = useAppStore((State) => State.PushToast);
  const [AppVersion, SetAppVersion] = useState(UnknownVersion);
  const [UpdateState, SetUpdateState] = useState<UpdateCheckState>('idle');
  const [RemoteVersion, SetRemoteVersion] = useState<string | null>(null);
  const [ReleaseUrl, SetReleaseUrl] = useState<string | null>(null);

  useEffect(() => {
    let IsMounted = true;
    const LoadVersion = async () => {
      try {
        const Version = await getVersion();
        if (IsMounted) SetAppVersion(Version);
      } catch (ErrorValue) {
        if (IsMounted) SetAppVersion(UnknownVersion);
        PushToast('error', `Could not read app version: ${String(ErrorValue)}`);
      }
    };
    void LoadVersion();
    return () => { IsMounted = false; };
  }, [PushToast]);

  const HandleDisplayModeChange = async (Mode: ColorDisplayMode) => {
    if (Mode === Config.colorDisplayMode) return;
    try {
      await PersistConfig({ ...Config, colorDisplayMode: Mode });
    } catch (ErrorValue) {
      PushToast('error', `Could not save display mode: ${String(ErrorValue)}`);
    }
  };

  const HandleOpenConfigFolder = async () => {
    try {
      await TauriCommands.OpenConfigFolder();
    } catch (ErrorValue) {
      PushToast('error', `Could not open config folder: ${String(ErrorValue)}`);
    }
  };

  const HandleOpenRepository = async () => {
    try {
      await TauriCommands.OpenUrl(RepositoryUrl);
    } catch (ErrorValue) {
      PushToast('error', `Could not open repository: ${String(ErrorValue)}`);
    }
  };

  const HandleOpenReleases = async () => {
    try {
      await TauriCommands.OpenUrl(ReleaseUrl ?? ReleasesUrl);
    } catch (ErrorValue) {
      PushToast('error', `Could not open releases: ${String(ErrorValue)}`);
    }
  };

  const HandleCheckUpdates = async () => {
    SetUpdateState('checking');
    SetRemoteVersion(null);
    SetReleaseUrl(null);
    try {
      const Remote = await TauriCommands.CheckForUpdates();
      const Comparison = CompareSemver(Remote.version, AppVersion);
      SetRemoteVersion(Remote.version);
      SetReleaseUrl(Remote.releaseUrl ?? null);
      SetUpdateState(Comparison > 0 ? 'available' : 'up-to-date');
      if (Number.isNaN(Comparison)) PushToast('warning', 'Could not compare update versions');
    } catch (ErrorValue) {
      SetUpdateState('error');
      PushToast('error', `Could not check for updates: ${String(ErrorValue)}`);
    }
  };

  return (
    <Overlay
      Label="Settings"
      OverlayName="settings"
      OnClose={OnClose}
      Width={Size.DialogWidth}
      Style={{ borderColor: Color.Border, padding: Space.Xl }}
      Children={<>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: Space.Xl }}>
        <span style={{ fontSize: Font.SizeLg, fontWeight: Font.WeightSemiBold, color: Color.Text }}>Settings</span>
        <Button Children={<CloseIcon Size={CloseIconSize} />} OnClick={OnClose} Height={Size.ButtonSm} Width={Size.ButtonSm} Title="Close settings" AriaLabel="Close settings" Variant="ghost" Style={{ padding: 0 }} />
      </div>

      <Divider Style={{ marginBottom: Space.Xl }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: Space.Xl }}>
        <SettingsSection Title="Display" Children={
          <SettingsRow Label="Color format" Children={
            <ToggleGroup
              Options={[
                { Value: 'hex', Label: 'HEX' },
                { Value: 'rgb', Label: 'RGB' },
              ]}
              Value={Config.colorDisplayMode}
              OnChange={(Value) => void HandleDisplayModeChange(Value)}
            />
          } />
        } />

        <SettingsSection Title="Data" Children={
          <SettingsRow Label="Config folder" Children={
            <Button
              Children={<><ExternalIcon Size={Size.SwatchOverlay} /> Open Folder</>}
              OnClick={() => void HandleOpenConfigFolder()}
              Height={Size.ButtonSm}
            />
          } />
        } />

        <SettingsSection Title="About" Children={
          <div style={{ display: 'flex', flexDirection: 'column', gap: Space.Sm }}>
            <InfoRow Label="Version" Value={AppVersion} />
            <InfoRow Label="Author" Value="yousv" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: Font.SizeSm, color: Color.TextMuted }}>Repository</span>
              <LinkButton Label={RepositoryLabel} OnClick={() => void HandleOpenRepository()} />
            </div>
          </div>
        } />

        <SettingsSection Title="Updates" Children={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: Space.Md }}>
            <UpdateStatus
              State={UpdateState}
              RemoteVersion={RemoteVersion}
              OnOpenReleases={() => void HandleOpenReleases()}
            />
            <Button
              Children={<>
                <span style={{ display: 'inline-flex', animation: UpdateState === 'checking' ? SpinAnimation : undefined }}>
                  <RefreshIcon Size={UpdateIconSize} />
                </span>
                {UpdateState === 'checking' ? 'Checking…' : 'Check for Updates'}
              </>}
              OnClick={() => void HandleCheckUpdates()}
              Height={Size.ButtonSm}
              IsDisabled={UpdateState === 'checking'}
            />
          </div>
        } />
      </div>

      <Divider Style={{ marginTop: Space.Xl, marginBottom: Space.Lg }} />

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button Children="Close" OnClick={OnClose} Height={Size.ButtonMd} Width={96} Variant="primary" />
      </div>
      </>}
    />
  );
}

function SettingsSection({ Title, Children }: { Title: string; Children: ReactNode }) {
  return (
    <div>
      <div style={{
        fontSize: Font.SizeSm,
        fontWeight: Font.WeightSemiBold,
        color: Color.TextMuted,
        letterSpacing: SectionLetterSpacing,
        textTransform: 'uppercase',
        marginBottom: Space.Md,
      }}>
        {Title}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: Space.Sm }}>{Children}</div>
    </div>
  );
}

function SettingsRow({ Label, Children }: { Label: string; Children: ReactNode }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Space.Xl,
      minHeight: SettingsRowMinHeight,
    }}>
      <span style={{ fontSize: Font.SizeSm, color: Color.Text }}>{Label}</span>
      {Children}
    </div>
  );
}

interface ToggleOption {
  Value: ColorDisplayMode;
  Label: string;
}

function ToggleButton({
  Option,
  IsActive,
  OnSelect,
}: {
  Option: ToggleOption;
  IsActive: boolean;
  OnSelect: () => void;
}) {
  const { IsHovered, IsFocused, InteractionHandlers } = UseInteractionState();

  return (
    <button
      type="button"
      aria-pressed={IsActive}
      onClick={OnSelect}
      {...InteractionHandlers}
      style={{
        height: ToggleButtonHeight,
        padding: `0 ${ToggleButtonHorizontalPadding}px`,
        background: IsActive ? Color.SurfaceHigh : 'transparent',
        border: `${BorderWidth}px solid ${IsActive ? Color.BorderStrong : 'transparent'}`,
        borderRadius: Radius.Sm,
        color: IsActive || IsHovered ? Color.Text : Color.TextMuted,
        fontSize: Font.SizeSm,
        fontWeight: Font.WeightMedium,
        cursor: 'pointer',
        transition: Transition.Quick,
        letterSpacing: ToggleLetterSpacing,
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      {Option.Label}
    </button>
  );
}

function ToggleGroup({
  Options,
  Value,
  OnChange,
}: {
  Options: ToggleOption[];
  Value: ColorDisplayMode;
  OnChange: (Value: ColorDisplayMode) => void;
}) {
  return (
    <div style={{
      display: 'inline-flex',
      background: Color.Surface,
      border: `${BorderWidth}px solid ${Color.Border}`,
      borderRadius: Radius.Md,
      padding: ToggleGroupPadding,
      gap: ToggleGap,
      flexShrink: 0,
    }}>
      {Options.map((Option) => (
        <ToggleButton
          key={Option.Value}
          Option={Option}
          IsActive={Option.Value === Value}
          OnSelect={() => OnChange(Option.Value)}
        />
      ))}
    </div>
  );
}

function LinkButton({ Label, OnClick }: { Label: string; OnClick: () => void }) {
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
        color: IsHovered ? Color.Text : Color.TextMuted,
        fontSize: Font.SizeSm,
        padding: 0,
        transition: Transition.Quick,
        textDecoration: IsHovered ? 'underline' : 'none',
        boxShadow: IsFocused ? Shadow.Focus : 'none',
      }}
    >
      {Label}
    </button>
  );
}

function InfoRow({ Label, Value }: { Label: string; Value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: Font.SizeSm, color: Color.TextMuted }}>{Label}</span>
      <span style={{ fontSize: Font.SizeSm, color: Color.Text, fontFamily: Font.Mono }}>{Value}</span>
    </div>
  );
}

interface UpdateStatusProps {
  State: UpdateCheckState;
  RemoteVersion: string | null;
  OnOpenReleases: () => void;
}

function UpdateStatus({ State, RemoteVersion, OnOpenReleases }: UpdateStatusProps) {
  if (State === 'idle') return <span style={{ fontSize: Font.SizeSm, color: UpdateStatusColors.idle }}>—</span>;
  if (State === 'checking') return <span style={{ fontSize: Font.SizeSm, color: UpdateStatusColors.checking }}>Checking…</span>;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: Space.Sm }}>
      <span style={{ color: UpdateStatusColors[State], display: 'inline-flex' }}>
        {State === 'up-to-date' ? <CheckIcon Size={UpdateIconSize} /> : <WarningIcon Size={UpdateIconSize} />}
      </span>
      <span style={{ fontSize: Font.SizeSm, color: Color.Text }}>
        {State === 'up-to-date' && 'You are up to date'}
        {State === 'error' && 'Could not check for updates'}
        {State === 'available' && <>
          v{RemoteVersion ?? ''} available{' '}
          <button
            type="button"
            onClick={OnOpenReleases}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color: Color.Text,
              fontSize: Font.SizeSm,
              textDecoration: 'underline',
            }}
          >
            View releases
          </button>
        </>}
      </span>
    </div>
  );
}
