import { Alert, Card, LinearProgress, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import SearchField from '../../components/SearchField';
import { useAuth } from '../../context/AuthContext';
import { useNotice } from '../../hooks';
import MatrixSaveBar from './MatrixSaveBar';
import PermissionMatrixTable from './PermissionMatrixTable';
import { usePermissionMatrix } from './usePermissionMatrix';

/** The matrix filters as you type, so pressing Enter has nothing left to commit. */
const NOTHING_TO_SUBMIT = () => {};

/**
 * Permission matrix: one block per feature, one row per role, one column per action.
 * ABP stores permissions per role, so the screen loads every role's set up front and writes
 * back only the roles that actually changed.
 */
export default function RolesPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const matrix = usePermissionMatrix(notice);

  const editable = can(P.roles.managePermissions);

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('roles.title')}
        subtitle={t('roles.matrixSubtitle', {
          roles: matrix.roles.length,
          features: matrix.features.length,
          granted: matrix.totalGranted,
        })}
        actions={
          <SearchField
            value={matrix.filter}
            onChange={matrix.setFilter}
            onSubmit={NOTHING_TO_SUBMIT}
            placeholder={t('roles.searchPermission')}
          />
        }
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      {!editable && <Alert severity="info">{t('roles.readOnly')}</Alert>}

      <Card>
        {(matrix.loading || matrix.saving) && <LinearProgress />}
        <PermissionMatrixTable matrix={matrix} editable={editable} />
      </Card>

      {editable && matrix.changedRoles.length > 0 && (
        <MatrixSaveBar
          changedRoles={matrix.changedRoles}
          saving={matrix.saving}
          onDiscard={matrix.discard}
          onSave={matrix.save}
        />
      )}
    </Stack>
  );
}
