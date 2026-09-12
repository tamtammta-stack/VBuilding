import { Box, Card, CardContent, LinearProgress, Stack, Tooltip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatusChip from '../../components/StatusChip';
import { formatDate } from '../../utils/format';
import { featureLabel } from '../plans/planRules';
import { usePlanUsage } from './usePlanUsage';

const FULL_PERCENT = 100;

/** How full a quota is, as a percentage the progress bar can take. */
function usedPercent(quota) {
  if (!quota.limit) return 0;
  return Math.min(FULL_PERCENT, Math.round((quota.used / quota.limit) * FULL_PERCENT));
}

/**
 * The ceiling the customer is working against: which plan they are on, how much of each quota is
 * gone, and which optional modules the plan includes.
 *
 * It loads itself rather than taking the usage as a prop, so the dashboard can drop it in as one
 * line and it can disappear on its own — the host has no plan to report on.
 *
 * A workspace with no subscription row is the one that most needs this card, not the one that
 * least needs it: it is running on the defined defaults, which are the smallest tier, and it will
 * meet that ceiling without warning. So only a missing answer hides the card; a missing plan name
 * does not.
 */
export default function PlanUsageCard() {
  const { t, i18n } = useTranslation();
  const usage = usePlanUsage();

  if (!usage) return null;

  const renderQuota = (quota) => {
    const unlimited = quota.limit === null || quota.limit === undefined;
    const percent = unlimited ? 0 : usedPercent(quota);

    return (
      <Box key={quota.feature}>
        <Stack direction="row" justifyContent="space-between" alignItems="baseline">
          <Typography variant="body2">{featureLabel(quota.feature, t)}</Typography>
          <Typography variant="caption" color="text.secondary">
            {unlimited
              ? t('plans.usedUnlimited', { used: quota.used })
              : t('plans.usedOf', { used: quota.used, limit: quota.limit })}
          </Typography>
        </Stack>

        <LinearProgress
          variant="determinate"
          value={percent}
          color={percent >= FULL_PERCENT ? 'error' : 'primary'}
          sx={{ height: 8, borderRadius: 4, mt: 0.5 }}
        />
      </Box>
    );
  };

  const renderModule = (module) => (
    <Tooltip key={module.feature} title={module.enabled ? '' : t('plans.featureNotIncluded')}>
      <span>
        <StatusChip
          label={featureLabel(module.feature, t)}
          color={module.enabled ? 'success' : 'default'}
        />
      </span>
    </Tooltip>
  );

  return (
    <Card>
      <CardContent>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
            {t('plans.currentPlan')}
          </Typography>
          <StatusChip label={usage.planName ?? t('plans.noPlan')} color="primary" />
          {usage.expiresAt && (
            <Typography variant="caption" color="text.secondary">
              {t('plans.expiresOn', { date: formatDate(usage.expiresAt, i18n.language) })}
            </Typography>
          )}
        </Stack>

        <Stack spacing={1.5}>{(usage.quotas ?? []).map(renderQuota)}</Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
          {(usage.modules ?? []).map(renderModule)}
        </Stack>
      </CardContent>
    </Card>
  );
}
