import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatusChip from '../../components/StatusChip';
import { formatDateTime, formatTime } from '../../utils/format';
import CaseAttachments from './CaseAttachments';
import CaseFact from './CaseFact';
import CaseNoteBox from './CaseNoteBox';
import { statusColor } from './caseRules';
import CaseTimeline from './CaseTimeline';

/**
 * Where the case stands, in the four terms the reporter asked about. A fact with nothing behind
 * it is dropped, which is how the completion time stays hidden until the case actually finishes.
 */
function trackingFacts(subject, t, at) {
  // Rejected cases never reach Resolved, so the completion time has to fall back to the closing
  // stamp rather than reading as "still running".
  const completedAt = subject?.resolvedAt ?? subject?.closedAt;

  return [
    { key: 'location', label: t('cases.location'), value: subject?.locationText },
    {
      key: 'eta',
      label: t('cases.eta'),
      value: subject?.eta ? at(subject.eta) : t('cases.etaUnknown'),
    },
    { key: 'nextUpdate', label: t('cases.nextUpdate'), value: at(subject?.nextUpdateAt) },
    {
      key: 'completedAt',
      label: t('cases.completedAt'),
      value: completedAt ? at(completedAt) : null,
    },
  ].filter((fact) => Boolean(fact.value));
}

const NO_CASE = { status: 0, caseType: 0, timeline: [] };

/**
 * Mockup 17.2 — what the reporter sees about their own case: where it stands, when management
 * acknowledged it, when the next word is due, and the public conversation.
 *
 * Only public timeline entries are rendered. The server already strips the internal ones for a
 * caller without Cases.InternalNote, but this dialog is the resident view whoever opens it, so a
 * staff member reading their own case here still sees exactly what the resident sees.
 */
export default function CaseTrackingDialog({ subject, open, onClose, onAddNote, onDownload }) {
  const { t, i18n } = useTranslation();
  const at = (value) => formatDateTime(value, i18n.language);

  // The dialog stays mounted while it animates closed, so there may be no case to show.
  const shown = subject ?? NO_CASE;
  const publicEntries = shown.timeline.filter((entry) => entry.isPublic);

  const receivedLabel = shown.respondedAt
    ? t('cases.receivedAt', { time: formatTime(shown.respondedAt, i18n.language) })
    : t('cases.notReceivedYet');

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('cases.trackingTitle', { code: shown.code })}</DialogTitle>

      <DialogContent dividers>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
          <StatusChip
            label={t(`enums.caseStatus.${shown.status}`)}
            color={statusColor(shown.status)}
          />
          <StatusChip label={t(`enums.caseType.${shown.caseType}`)} />
          {shown.isEmergency && <StatusChip color="error" label={t('cases.emergency')} />}
        </Stack>

        {/* The conclusion is the answer the reporter has been waiting for, so it is given a frame
            of its own directly under the status instead of being read out of the timeline. */}
        {shown.finalResult && (
          <Paper variant="outlined" sx={{ p: 2, mb: 2, borderColor: 'primary.main' }}>
            <Typography variant="subtitle2" color="primary.main" gutterBottom>
              {t('cases.finalResult')}
            </Typography>
            <Typography variant="body2">{shown.finalResult}</Typography>
          </Paper>
        )}

        <Typography variant="body2" sx={{ mb: 2 }}>
          {shown.content}
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {receivedLabel}
        </Typography>

        <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
          {trackingFacts(shown, t, at).map((fact) => (
            <CaseFact key={fact.key} label={fact.label} value={fact.value} />
          ))}
        </Stack>

        {/* Read-only here: the timeline only names a file, this is where it can be opened. */}
        {shown.attachments?.length > 0 && (
          <>
            <Divider sx={{ my: 2 }} />
            <CaseAttachments subject={shown} onDownload={onDownload} />
          </>
        )}

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" gutterBottom>
          {t('cases.publicUpdates')}
        </Typography>

        <CaseTimeline entries={publicEntries} />

        {onAddNote && (
          <>
            <Divider sx={{ my: 2 }} />
            <CaseNoteBox label={t('cases.yourNote')} onSend={onAddNote} />
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
