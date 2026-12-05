import { ConfirmDialog } from './ConfirmDialog';

interface StaleFileDialogProps {
  Filenames: string[];
  OnOverwrite: () => void;
  OnReload: () => void;
  OnCancel: () => void;
}

export function StaleFileDialog({ Filenames, OnOverwrite, OnReload, OnCancel }: StaleFileDialogProps) {
  return (
    <ConfirmDialog
      Title="File changed on disk"
      Message={`${Filenames.join(', ')} changed since it was loaded. Overwrite the disk version, or reload the disk version and lose pending edits?`}
      ConfirmLabel="Overwrite"
      AlternativeLabel="Reload from disk"
      Tone="warning"
      OnConfirm={OnOverwrite}
      OnAlternative={OnReload}
      OnCancel={OnCancel}
    />
  );
}
