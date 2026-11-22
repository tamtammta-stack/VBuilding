import EditIcon from '@mui/icons-material/Edit';
import { IconButton, Paper, Stack, Tooltip } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import DataTable from '../../components/DataTable';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useNotice } from '../../hooks';
import BuildingDialog from './BuildingDialog';
import { useBuildings } from './useBuildings';

/**
 * The buildings of the workspace. Editing is offered only to those who may both change a
 * building and read the projects it can be moved to.
 */
export default function BuildingsPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();

  const canEdit = can(P.buildings.edit) && can(P.projects.view);
  const buildings = useBuildings({ notice, canEdit });
  const [editing, setEditing] = useState(null);

  async function handleSave(draft) {
    if (await buildings.save(editing, draft)) setEditing(null);
  }

  const columns = [
    { key: 'projectName', label: t('buildings.project') },
    { key: 'code', label: t('buildings.code') },
    { key: 'name', label: t('buildings.name') },
    { key: 'address', label: t('buildings.address') },
    { key: 'numberOfFloors', label: t('buildings.floorCount'), align: 'right' },
    { key: 'apartmentCount', label: t('buildings.apartmentCount'), align: 'right' },
  ];

  if (canEdit) {
    columns.push({
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (building) => (
        <Tooltip title={t('common.edit')}>
          <IconButton size="small" onClick={() => setEditing(building)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    });
  }

  return (
    <Stack spacing={2}>
      <PageHeader title={t('buildings.title')} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Paper>
        <DataTable
          columns={columns}
          rows={buildings.items}
          loading={buildings.loading}
          size="small"
        />
      </Paper>

      <BuildingDialog
        building={editing}
        projects={buildings.projects}
        onClose={() => setEditing(null)}
        onSubmit={handleSave}
      />
    </Stack>
  );
}
