import { exportFileName, serializeExport } from '../../logic/appData';
import { useAppData } from '../../state/useAppData';
import { Button } from '../Button';

/** Downloads all decks and cards as a JSON file. */
export function ExportButton() {
  const { data } = useAppData();

  const download = () => {
    const blob = new Blob([serializeExport(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportFileName(Date.now());
    document.body.append(link);
    link.click();
    link.remove();
    // Revoked on the next task: some browsers (Safari) cancel the download if it's revoked
    // synchronously. Fire-and-forget; revoking is harmless even after unmount.
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <Button variant="primary" onClick={download} disabled={data.decks.length === 0}>
      دانلود فایل JSON
    </Button>
  );
}
