import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { Button, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IMPORT_KIND, apartmentsApi } from '../../api';
import { F } from '../../api/features';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import ImportDialog from '../../components/ImportDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useLookup, useNotice } from '../../hooks';
import CreateAccountDialog from './CreateAccountDialog';
import ResidentFilters from './ResidentFilters';
import ResidentFormDialog from './ResidentFormDialog';
import ResidentTable from './ResidentTable';
import { useResidents } from './useResidents';

/** The residents of one building, and the portal accounts they sign in with. */
export default function ResidentsPage() {
  const { t } = useTranslation();
  const { can, hasFeature } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const [buildingId, setBuildingId] = useState(null);
  const [filters, setFilters] = useState({ type: '' });
  const [residentEditor, setResidentEditor] = useState(null);
  const [accountTarget, setAccountTarget] = useState(null);
  const [isImportOpen, setImportOpen] = useState(false);

  const { options: apartments } = useLookup(
    () => apartmentsApi.lookup(buildingId),
    [buildingId],
    Boolean(buildingId),
  );

  const residents = useResidents({ buildingId, filters, notice, confirm });

  const handleFilterChange = (field, value) =>
    setFilters((previous) => ({ ...previous, [field]: value }));

  async function handleSaveResident(draft) {
    if (await residents.save(residentEditor.resident, draft)) setResidentEditor(null);
  }

  async function handleCreateAccount(draft) {
    if (await residents.createAccount(accountTarget, draft)) setAccountTarget(null);
  }

  // Each action is gated on the permission its endpoint actually requires. Import needs a second
  // gate: a plan that does not include it has no import endpoint to offer, so the button goes
  // away rather than sitting there disabled and advertising an upsell.
  const headerActions = (
    <>
      {can(P.import) && hasFeature(F.modules.excelImport) && (
        <Button startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>
          {t('residents.importExcel')}
        </Button>
      )}

      {can(P.residents.create) && (
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          disabled={apartments.length === 0}
          onClick={() => setResidentEditor({ resident: null })}
        >
          {t('residents.add')}
        </Button>
      )}
    </>
  );

  return (
    <Stack spacing={2}>
      <PageHeader title={t('residents.title')} actions={headerActions} />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <ResidentFilters
        buildingId={buildingId}
        onBuildingChange={setBuildingId}
        filters={filters}
        onFilterChange={handleFilterChange}
        search={{
          keyword: residents.keyword,
          onChange: residents.setKeyword,
          onSubmit: residents.submitSearch,
        }}
      />

      <ResidentTable
        residents={residents.items}
        loading={residents.loading}
        pagination={residents.pagination}
        onCreateAccount={can(P.residents.manageAccount) ? setAccountTarget : undefined}
        onEdit={can(P.residents.edit) ? (resident) => setResidentEditor({ resident }) : undefined}
        onDelete={can(P.residents.delete) ? residents.remove : undefined}
      />

      <ResidentFormDialog
        open={Boolean(residentEditor)}
        resident={residentEditor?.resident}
        apartments={apartments}
        onClose={() => setResidentEditor(null)}
        onSubmit={handleSaveResident}
      />

      <CreateAccountDialog
        open={Boolean(accountTarget)}
        resident={accountTarget}
        onClose={() => setAccountTarget(null)}
        onSubmit={handleCreateAccount}
      />

      <ImportDialog
        open={isImportOpen}
        onClose={() => setImportOpen(false)}
        buildingId={buildingId}
        kind={IMPORT_KIND.residents}
        onDone={residents.reload}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
