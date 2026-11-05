import AddIcon from '@mui/icons-material/Add';
import { Button, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apartmentsApi } from '../../api';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useLookup, useNotice } from '../../hooks';
import { useVehicles } from './useVehicles';
import VehicleFilters from './VehicleFilters';
import VehicleFormDialog from './VehicleFormDialog';
import VehicleTable from './VehicleTable';

/** The vehicles registered to the apartments of one building. */
export default function VehiclesPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const [buildingId, setBuildingId] = useState(null);
  const [filters, setFilters] = useState({ type: '' });
  const [vehicleEditor, setVehicleEditor] = useState(null);

  const { options: apartments } = useLookup(
    () => apartmentsApi.lookup(buildingId),
    [buildingId],
    Boolean(buildingId),
  );

  const vehicles = useVehicles({ buildingId, filters, notice, confirm });

  const handleFilterChange = (field, value) =>
    setFilters((previous) => ({ ...previous, [field]: value }));

  async function handleSaveVehicle(draft) {
    if (await vehicles.save(vehicleEditor.vehicle, draft)) setVehicleEditor(null);
  }

  // A vehicle belongs to an apartment, so there is nothing to register until they have loaded.
  const registerAction = can(P.vehicles.create) && (
    <Button
      variant="contained"
      startIcon={<AddIcon />}
      disabled={apartments.length === 0}
      onClick={() => setVehicleEditor({ vehicle: null })}
    >
      {t('vehicles.add')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader title={t('vehicles.title')} actions={registerAction} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <VehicleFilters
        buildingId={buildingId}
        onBuildingChange={setBuildingId}
        filters={filters}
        onFilterChange={handleFilterChange}
        search={{
          keyword: vehicles.keyword,
          onChange: vehicles.setKeyword,
          onSubmit: vehicles.submitSearch,
        }}
      />

      <VehicleTable
        vehicles={vehicles.items}
        loading={vehicles.loading}
        pagination={vehicles.pagination}
        onEdit={can(P.vehicles.edit) ? (vehicle) => setVehicleEditor({ vehicle }) : undefined}
        onDelete={can(P.vehicles.delete) ? vehicles.remove : undefined}
      />

      <VehicleFormDialog
        open={Boolean(vehicleEditor)}
        vehicle={vehicleEditor?.vehicle}
        apartments={apartments}
        onClose={() => setVehicleEditor(null)}
        onSubmit={handleSaveVehicle}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
