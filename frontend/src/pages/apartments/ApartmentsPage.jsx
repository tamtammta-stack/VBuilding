import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { Button, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IMPORT_KIND, floorsApi } from '../../api';
import { F } from '../../api/features';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import ImportDialog from '../../components/ImportDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useLookup, useNotice } from '../../hooks';
import ApartmentDetailDialog from './ApartmentDetailDialog';
import ApartmentFilters from './ApartmentFilters';
import ApartmentFormDialog from './ApartmentFormDialog';
import ApartmentTable from './ApartmentTable';
import GenerateFloorsDialog from './GenerateFloorsDialog';
import { useApartments } from './useApartments';

/** The apartments of one building, with the floors and residents that hang off them. */
export default function ApartmentsPage() {
  const { t } = useTranslation();
  const { can, hasFeature } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const [buildingId, setBuildingId] = useState(null);
  const [filters, setFilters] = useState({ floorId: '', status: '' });
  const [apartmentEditor, setApartmentEditor] = useState(null);
  const [isGenerateOpen, setGenerateOpen] = useState(false);
  const [isImportOpen, setImportOpen] = useState(false);

  const { options: floors } = useLookup(
    () => floorsApi.ofBuilding(buildingId),
    [buildingId],
    Boolean(buildingId),
  );

  const apartments = useApartments({ buildingId, filters, notice, confirm });

  const handleFilterChange = (field, value) =>
    setFilters((previous) => ({ ...previous, [field]: value }));

  function handleBuildingChange(id) {
    setBuildingId(id);
    // The floor list belongs to the previous building, so keeping the filter would silently
    // empty the table.
    setFilters((previous) => ({ ...previous, floorId: '' }));
  }

  async function handleSaveApartment(draft) {
    if (await apartments.save(apartmentEditor.apartment, draft)) setApartmentEditor(null);
  }

  async function handleGenerate(draft) {
    if (await apartments.generate(draft)) setGenerateOpen(false);
  }

  // Each action is gated on the permission its endpoint actually requires. Import needs a second
  // gate: a plan that does not include it has no import endpoint to offer, so the button goes
  // away rather than sitting there disabled and advertising an upsell.
  const headerActions = (
    <>
      {can(P.import) && hasFeature(F.modules.excelImport) && (
        <Button startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>
          {t('apartments.importExcel')}
        </Button>
      )}

      {can(P.floors.create) && (
        <Button onClick={() => setGenerateOpen(true)}>{t('apartments.generate')}</Button>
      )}

      {can(P.apartments.create) && (
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          disabled={floors.length === 0}
          onClick={() => setApartmentEditor({ apartment: null })}
        >
          {t('apartments.add')}
        </Button>
      )}
    </>
  );

  return (
    <Stack spacing={2}>
      <PageHeader title={t('apartments.title')} actions={headerActions} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <ApartmentFilters
        buildingId={buildingId}
        onBuildingChange={handleBuildingChange}
        floors={floors}
        filters={filters}
        onFilterChange={handleFilterChange}
        search={{
          keyword: apartments.keyword,
          onChange: apartments.setKeyword,
          onSubmit: apartments.submitSearch,
        }}
      />

      <ApartmentTable
        apartments={apartments.items}
        loading={apartments.loading}
        pagination={apartments.pagination}
        onOpenDetail={apartments.openDetail}
        onEdit={
          can(P.apartments.edit) ? (apartment) => setApartmentEditor({ apartment }) : undefined
        }
        onDelete={can(P.apartments.delete) ? apartments.remove : undefined}
      />

      <ApartmentFormDialog
        open={Boolean(apartmentEditor)}
        apartment={apartmentEditor?.apartment}
        floors={floors}
        onClose={() => setApartmentEditor(null)}
        onSubmit={handleSaveApartment}
      />

      <GenerateFloorsDialog
        open={isGenerateOpen}
        onClose={() => setGenerateOpen(false)}
        onSubmit={handleGenerate}
      />

      <ApartmentDetailDialog
        apartment={apartments.detail}
        open={Boolean(apartments.detail)}
        onClose={apartments.closeDetail}
      />

      <ImportDialog
        open={isImportOpen}
        onClose={() => setImportOpen(false)}
        buildingId={buildingId}
        kind={IMPORT_KIND.apartments}
        onDone={apartments.reload}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
