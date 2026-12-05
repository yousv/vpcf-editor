import { useMemo } from 'react';
import { useAppStore } from '../Store/AppStore';

export function useFilteredFiles() {
  const LoadedFiles = useAppStore((State) => State.LoadedFiles);
  const FileSearchQuery = useAppStore((State) => State.FileSearchQuery);

  return useMemo(
    () => LoadedFiles.filter((File) =>
      File.filename.toLowerCase().includes(FileSearchQuery.toLowerCase())),
    [FileSearchQuery, LoadedFiles]
  );
}
