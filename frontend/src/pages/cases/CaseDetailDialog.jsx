import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatusChip from '../../components/StatusChip';
import CaseEtaHistory from './CaseEtaHistory';
import CaseFacts from './CaseFacts';
import { isActionable, priorityColor, statusColor } from './caseRules';
import CaseStatusActions from './CaseStatusActions';
import CaseTimeline from './CaseTimeline';
import CaseUpdateForm from './CaseUpdateForm';
import RelatedCasesTable from './RelatedCasesTable';

/**
 * Mockup 17.3 — one case in full for the people who handle it.
 *
 * `actions` arrives already filtered by permission, so this dialog never asks who the reader is:
 * a handler that is missing simply takes its control with it. On a closed or rejected case the
 * whole write half disappears, because the domain would refuse every one of those commands.
 */
export default function CaseDetailDialog({ subject, open, onClose, actions, related }) {
  const { t } = useTranslation();

  if (!subject) return null;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{t('cases.detailTitle', { code: subject.code })}</DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <StatusChip
              label={t(`enums.caseStatus.${subject.status}`)}
              color={statusColor(subject.status)}
            />
            <StatusChip
              label={t(`enums.casePriority.${subject.priority}`)}
              color={priorityColor(subject.priority)}
            />
            <StatusChip label={t(`enums.caseType.${subject.caseType}`)} />
            {subject.isEmergency && <StatusChip color="error" label={t('cases.emergency')} />}
            {subject.isEscalated && <StatusChip color="warning" label={t('cases.escalated')} />}
          </Stack>

          <Typography variant="body2">{subject.content}</Typography>

          <CaseFacts subject={subject} />

          {isActionable(subject) && (
            <>
              <Divider />
              <CaseStatusActions
                subject={subject}
                nextStatuses={related.nextStatuses}
                actions={actions}
              />
              <Divider />
              {/* Every command appends a timeline entry, so its length is the case's revision:
                  keying on it re-seeds the forms from the refreshed case after each submission. */}
              <CaseUpdateForm
                key={subject.timeline.length}
                subject={subject}
                nextStatuses={related.nextStatuses}
                actions={actions}
              />
            </>
          )}

          <Divider />
          <CaseEtaHistory changes={subject.etaChanges} />

          <Divider />
          <Stack spacing={1}>
            <Typography variant="subtitle2">{t('cases.timeline')}</Typography>
            <CaseTimeline entries={subject.timeline} />
          </Stack>

          <Divider />
          <RelatedCasesTable cases={related.history} />
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
