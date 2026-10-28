import { Chip, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { roleLabel, sortRoleNames } from '../../utils/roles';

/**
 * The roles of one row. Three states have to be told apart: `undefined` while the per-row lookup
 * is still running, `null` when it failed, and an empty array for an account that genuinely has
 * no role — the last two would otherwise both read as "no roles".
 */
export default function UserRoleChips({ roleNames }) {
  const { t } = useTranslation();

  return (
    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
      {roleNames === null && (
        <Typography variant="caption" color="text.disabled">
          {t('common.notAvailable')}
        </Typography>
      )}
      {roleNames?.length === 0 && (
        <Typography variant="caption" color="text.secondary">
          {t('common.none')}
        </Typography>
      )}
      {sortRoleNames(roleNames ?? []).map((role) => (
        <Chip
          key={role}
          label={roleLabel(t, role)}
          size="small"
          color="primary"
          variant="outlined"
        />
      ))}
    </Stack>
  );
}
