import { useCallback, useEffect, useState } from 'react';
import type { SharedColorGroup } from '../Types';
import { useAppStore } from '../Store/AppStore';
import { TauriCommands } from '../Utils/TauriCommands';
import { UseLatest } from './UseLatest';
import { SharedColorDebounceMilliseconds } from '../Constants';

export function useSharedColors() {
  const [Groups, SetGroups] = useState<SharedColorGroup[]>([]);
  const [RefreshKey, SetRefreshKey] = useState(0);
  const LoadedFileCount = useAppStore((State) => State.LoadedFiles.length);
  const FolderPath = useAppStore((State) => State.Config.folderPath);
  const Threshold = useAppStore((State) => State.Config.colorMatchThreshold);
  const PushToast = useAppStore((State) => State.PushToast);
  const LatestToast = UseLatest(PushToast);

  useEffect(() => {
    if (LoadedFileCount === 0) {
      SetGroups([]);
      return;
    }

    const Timer = window.setTimeout(() => {
      TauriCommands.ComputeSharedColors(Threshold)
        .then((Result) => SetGroups(Result))
        .catch((ErrorValue) => LatestToast.current('error', `Could not load shared colors: ${String(ErrorValue)}`));
    }, SharedColorDebounceMilliseconds);

    return () => window.clearTimeout(Timer);
  }, [FolderPath, LatestToast, LoadedFileCount, RefreshKey, Threshold]);

  const Refresh = useCallback(() => SetRefreshKey((Key) => Key + 1), []);
  return { Groups: Groups, Refresh: Refresh };
}
