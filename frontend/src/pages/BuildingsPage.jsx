import { Paper, Stack } from '@mui/material';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { buildingsApi } from '../api';
import DataTable from '../components/DataTable';
import NoticeBar from '../components/NoticeBar';
import PageHeader from '../components/PageHeader';
import { useLookup, useNotice } from '../hooks';

/** Read-only list of the buildings the signed-in user manages. */
export default function BuildingsPage() {
  const { t } = useTranslation();
  const notice = useNotice();
  const { showError } = notice;

  const { options: buildings, loading, error } = useLookup(buildingsApi.options, []);

  // `useLookup` keeps the failure instead of swallowing it, so an empty table can say why.
  useEffect(() => {
    if (error) showError(error);
  }, [error, showError]);

  const columns = [
    { key: 'projectName', label: t('buildings.project') },
    { key: 'code', label: t('buildings.code') },
    { key: 'name', label: t('buildings.name') },
    { key: 'address', label: t('buildings.address') },
    { key: 'numberOfFloors', label: t('buildings.floorCount'), align: 'right' },
    { key: 'apartmentCount', label: t('buildings.apartmentCount'), align: 'right' },
  ];

  return (
    <Stack spacing={2}>
      <PageHeader title={t('buildings.title')} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Paper>
        <DataTable columns={columns} rows={buildings} loading={loading} size="small" />
      </Paper>
    </Stack>
  );
}
