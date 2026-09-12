import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '../../utils/format';

/**
 * Nhật ký vụ việc, oldest first. The list is append-only by design — the specification forbids
 * removing history — so there is no edit or delete affordance anywhere on it.
 *
 * The caller decides which entries to pass: the resident dialog hands over the public ones only.
 */
export default function CaseTimeline({ entries }) {
  const { t, i18n } = useTranslation();

  if (entries.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        {t('cases.noTimeline')}
      </Typography>
    );
  }

  return (
    <Stack spacing={1.5}>
      {entries.map((entry) => (
        <Stack key={entry.id} direction="row" spacing={1.5} alignItems="flex-start">
          <Box
            sx={{
              width: 8,
              height: 8,
              mt: 0.75,
              flexShrink: 0,
              borderRadius: '50%',
              bgcolor: 'primary.main',
            }}
          />
          <Box>
            <Typography variant="caption" color="text.secondary">
              {formatDateTime(entry.at, i18n.language)}
              {entry.actorName ? ` · ${entry.actorName}` : ''}
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {t(`enums.caseEvent.${entry.eventType}`)}
              {entry.toStatus != null && ` — ${t(`enums.caseStatus.${entry.toStatus}`)}`}
            </Typography>
            {entry.detail && <Typography variant="body2">{entry.detail}</Typography>}
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}
