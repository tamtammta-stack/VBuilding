import { Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatusChip from '../../components/StatusChip';
import { formatTime } from '../../utils/format';
import { slaCountdownLabel } from './caseRules';

/**
 * What is wrong with a row at a glance, worst first: whether it is an emergency, how far past the
 * response commitment it is, and what it is currently promised or waiting on.
 *
 * The status itself is not repeated here — the row already carries a status chip.
 */
export default function CaseBadges({ subject }) {
  const { t, i18n } = useTranslation();

  return (
    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
      {subject.isEmergency && <StatusChip color="error" label={t('cases.emergency')} />}
      {subject.isSlaBreached && (
        <StatusChip color="error" label={slaCountdownLabel(subject, t)} />
      )}
      {subject.isEscalated && <StatusChip color="warning" label={t('cases.escalated')} />}
      {subject.isEtaBreached && <StatusChip color="warning" label={t('cases.etaBreached')} />}
      {subject.isUpdateOverdue && <StatusChip color="warning" label={t('cases.updateOverdue')} />}
      {subject.eta && (
        <StatusChip label={t('cases.etaBadge', { time: formatTime(subject.eta, i18n.language) })} />
      )}
    </Stack>
  );
}
