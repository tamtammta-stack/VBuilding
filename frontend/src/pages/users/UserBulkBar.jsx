import { Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import { useAuth } from '../../context/AuthContext';
import { BULK_ACTION } from './useUserList';

/** Appears above the table while rows are selected, and offers what may be done to all of them. */
export default function UserBulkBar({ users }) {
  const { t } = useTranslation();
  const { can } = useAuth();

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={2}
      sx={{ px: 2, py: 1, bgcolor: 'action.hover' }}
    >
      <Typography variant="body2" sx={{ flexGrow: 1 }}>
        {t('users.selectedCount', { count: users.selectedIds.length })}
      </Typography>

      {can(P.users.edit) && (
        <>
          <Button size="small" onClick={() => users.applyToSelection(BULK_ACTION.activate)}>
            {t('users.activate')}
          </Button>
          <Button size="small" onClick={() => users.applyToSelection(BULK_ACTION.deactivate)}>
            {t('users.deactivate')}
          </Button>
        </>
      )}

      {can(P.users.delete) && (
        <Button
          size="small"
          color="error"
          onClick={() => users.applyToSelection(BULK_ACTION.delete)}
        >
          {t('common.delete')}
        </Button>
      )}

      <Button size="small" onClick={users.clearSelection}>
        {t('common.cancel')}
      </Button>
    </Stack>
  );
}
