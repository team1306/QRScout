import { Button } from '@/components/ui/button';
import { useQRScoutState } from '@/store/store';
import { downloadTextFile } from '@/util/download';
import { csvFilename, serializeCsv } from '@/util/serialize';
import { Download } from 'lucide-react';

export type CommitButtonProps = {
  disabled?: boolean;
};

/** Downloads the current form data as a CSV file. */
export function CommitButton(props: CommitButtonProps) {
  const commit = () => {
    // Read the store when clicked so the file always has the latest values.
    const { fieldValues } = useQRScoutState.getState();
    downloadTextFile(csvFilename(fieldValues), serializeCsv(fieldValues));
  };

  return (
    <Button onClick={commit} disabled={props.disabled}>
      <Download className="size-5" />
      Commit
    </Button>
  );
}
