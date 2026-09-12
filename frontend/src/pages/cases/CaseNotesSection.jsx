import LockIcon from '@mui/icons-material/Lock';
import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatusChip from '../../components/StatusChip';
import { formatDateTime } from '../../utils/format';
import CaseNoteBox from './CaseNoteBox';

/**
 * Ghi chú, public and internal in one thread so the order of the conversation is preserved.
 *
 * Internal notes only reach the client when the caller holds Cases.InternalNote, so the ones
 * rendered here are always ones the reader is allowed to see; the lock chip says which is which.
 */
export default function CaseNotesSection({ subject, onAddPublicNote, onAddInternalNote }) {
  const { t, i18n } = useTranslation();
  const notes = subject.notes ?? [];

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2">{t('cases.notes')}</Typography>

      {notes.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          {t('cases.noNotes')}
        </Typography>
      )}

      {notes.map((note) => (
        <Box key={note.id}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="caption" color="text.secondary">
              {note.authorName ?? t('common.notAvailable')} ·{' '}
              {formatDateTime(note.creationTime, i18n.language)}
            </Typography>
            {note.isInternal && (
              <StatusChip
                color="warning"
                label={t('cases.internalNote')}
                icon={<LockIcon fontSize="small" />}
              />
            )}
          </Stack>
          <Typography variant="body2">{note.content}</Typography>
        </Box>
      ))}

      {onAddPublicNote && (
        <CaseNoteBox
          label={t('cases.publicNote')}
          onSend={(content) => onAddPublicNote(subject, content)}
        />
      )}

      {onAddInternalNote && (
        <CaseNoteBox
          label={t('cases.internalNote')}
          onSend={(content) => onAddInternalNote(subject, content)}
        />
      )}
    </Stack>
  );
}
