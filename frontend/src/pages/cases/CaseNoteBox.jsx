import SendIcon from '@mui/icons-material/Send';
import { Button, Stack, TextField } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const NOTE_ROWS = 2;

/**
 * A box that sends one note and clears itself only when the send succeeded, so a rejected note is
 * still there to retry. Both case dialogs use it; the caller decides which audience it writes to.
 *
 * `onSend` is expected to resolve to a boolean, which is what `useNotice().run` already returns.
 */
export default function CaseNoteBox({ label, onSend }) {
  const { t } = useTranslation();
  const [content, setContent] = useState('');

  async function handleSend() {
    const text = content.trim();
    if (!text) return;
    if (await onSend(text)) setContent('');
  }

  return (
    <Stack spacing={1}>
      <TextField
        multiline
        rows={NOTE_ROWS}
        size="small"
        label={label}
        value={content}
        onChange={(event) => setContent(event.target.value)}
      />
      <Stack direction="row" justifyContent="flex-end">
        <Button
          size="small"
          variant="contained"
          startIcon={<SendIcon />}
          disabled={!content.trim()}
          onClick={handleSend}
        >
          {t('cases.send')}
        </Button>
      </Stack>
    </Stack>
  );
}
