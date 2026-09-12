import AddIcon from '@mui/icons-material/Add';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import { Button, Stack, Tab, Tabs } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useNotice } from '../../hooks';
import FeeTypeDialog from './FeeTypeDialog';
import FeeTypeTable from './FeeTypeTable';
import GenerateInvoicesDialog from './GenerateInvoicesDialog';
import InvoiceDetailDialog from './InvoiceDetailDialog';
import InvoiceFilters from './InvoiceFilters';
import { CURRENT_YEAR } from './invoiceRules';
import InvoiceSummaryCards from './InvoiceSummaryCards';
import InvoiceTable from './InvoiceTable';
import RecordPaymentDialog from './RecordPaymentDialog';
import { useFeeTypes } from './useFeeTypes';
import { useInvoices } from './useInvoices';

const INVOICES_TAB = 0;
const FEE_TYPES_TAB = 1;

/** Fees and invoices: the invoice list of one building and the fee-type catalogue behind it. */
export default function FeesPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const [tab, setTab] = useState(INVOICES_TAB);
  const [buildingId, setBuildingId] = useState(null);
  const [filters, setFilters] = useState({ year: CURRENT_YEAR, month: '', status: '' });

  const canViewFeeTypes = can(P.feeTypes.view);
  const invoices = useInvoices({ buildingId, filters, notice, confirm });
  const feeTypes = useFeeTypes({ enabled: canViewFeeTypes, notice, confirm });

  const [paymentTarget, setPaymentTarget] = useState(null);
  const [isGenerateOpen, setGenerateOpen] = useState(false);
  const [feeTypeEditor, setFeeTypeEditor] = useState(null);

  const handleFilterChange = (field, value) =>
    setFilters((previous) => ({ ...previous, [field]: value }));

  const handleOpenPayment = (invoice) => setPaymentTarget(invoice);

  async function handleGenerate(draft) {
    if (await invoices.generate(draft)) setGenerateOpen(false);
  }

  async function handleRecordPayment(draft) {
    if (await invoices.recordPayment(paymentTarget, draft)) setPaymentTarget(null);
  }

  async function handleSaveFeeType(draft) {
    if (await feeTypes.save(feeTypeEditor.feeType, draft)) setFeeTypeEditor(null);
  }

  const collectPayment = can(P.invoices.collect) ? handleOpenPayment : undefined;

  const generateAction = can(P.invoices.generate) && (
    <Button
      variant="contained"
      startIcon={<PlaylistAddIcon />}
      disabled={!buildingId}
      onClick={() => setGenerateOpen(true)}
    >
      {t('fees.generate')}
    </Button>
  );

  const addFeeTypeAction = can(P.feeTypes.create) && (
    <Button
      variant="contained"
      startIcon={<AddIcon />}
      onClick={() => setFeeTypeEditor({ feeType: null })}
    >
      {t('fees.addFeeType')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('fees.title')}
        subtitle={t('fees.subtitle')}
        actions={tab === INVOICES_TAB ? generateAction : addFeeTypeAction}
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Tabs value={tab} onChange={(_, value) => setTab(value)}>
        <Tab label={t('fees.tabInvoices')} />
        {canViewFeeTypes && <Tab label={t('fees.tabFeeTypes')} />}
      </Tabs>

      {tab === INVOICES_TAB && (
        <>
          <InvoiceSummaryCards summary={invoices.summary} />

          <InvoiceFilters
            buildingId={buildingId}
            onBuildingChange={setBuildingId}
            filters={filters}
            onFilterChange={handleFilterChange}
            search={{
              keyword: invoices.keyword,
              onChange: invoices.setKeyword,
              onSubmit: invoices.submitSearch,
            }}
          />

          <InvoiceTable
            invoices={invoices.items}
            loading={invoices.loading}
            pagination={invoices.pagination}
            onOpenDetail={invoices.openDetail}
            onRecordPayment={collectPayment}
          />
        </>
      )}

      {tab === FEE_TYPES_TAB && (
        <FeeTypeTable
          feeTypes={feeTypes.items}
          loading={feeTypes.loading}
          onEdit={can(P.feeTypes.edit) ? (feeType) => setFeeTypeEditor({ feeType }) : undefined}
          onDelete={can(P.feeTypes.delete) ? feeTypes.remove : undefined}
        />
      )}

      <InvoiceDetailDialog
        invoice={invoices.detail}
        open={Boolean(invoices.detail)}
        onClose={invoices.closeDetail}
        onRecordPayment={collectPayment}
        onCancel={can(P.invoices.edit) ? invoices.cancel : undefined}
      />

      <RecordPaymentDialog
        open={Boolean(paymentTarget)}
        invoice={paymentTarget}
        onClose={() => setPaymentTarget(null)}
        onSubmit={handleRecordPayment}
      />

      <GenerateInvoicesDialog
        open={isGenerateOpen}
        feeTypes={feeTypes.items}
        onClose={() => setGenerateOpen(false)}
        onSubmit={handleGenerate}
      />

      <FeeTypeDialog
        open={Boolean(feeTypeEditor)}
        feeType={feeTypeEditor?.feeType}
        onClose={() => setFeeTypeEditor(null)}
        onSubmit={handleSaveFeeType}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
