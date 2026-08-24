import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import PaidIcon from '@mui/icons-material/Paid';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SavingsIcon from '@mui/icons-material/Savings';
import VisibilityIcon from '@mui/icons-material/Visibility';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api, { errorMessage, paging } from '../api/client';
import BuildingFilter from '../components/BuildingFilter';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import StatusChip from '../components/StatusChip';
import {
  FeeCalculationValues,
  InvoiceStatusColor,
  InvoiceStatusValues,
  PaymentMethodValues,
  enumOptions,
  formatCurrency,
  formatDate,
} from '../api/enums';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const emptyFeeType = {
  code: '',
  name: '',
  calculation: 0,
  unitPrice: 0,
  unit: '',
  isActive: true,
  note: '',
};

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

export default function FeesPage() {
  const { t } = useTranslation();
  const { can } = useAuth();

  const [tab, setTab] = useState(0);
  const [buildingId, setBuildingId] = useState(null);
  const [filters, setFilters] = useState({ year: currentYear, month: '', status: '' });
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);

  const [data, setData] = useState({ items: [], totalCount: 0 });
  const [summary, setSummary] = useState(null);
  const [feeTypes, setFeeTypes] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [detail, setDetail] = useState(null);
  const [paymentForm, setPaymentForm] = useState(null);
  const [generateForm, setGenerateForm] = useState(null);
  const [feeForm, setFeeForm] = useState(null);

  const statusOptions = enumOptions(t, 'invoiceStatus', InvoiceStatusValues);
  const methodOptions = enumOptions(t, 'paymentMethod', PaymentMethodValues);
  const calculationOptions = enumOptions(t, 'feeCalculation', FeeCalculationValues);

  const invoiceParams = useCallback(
    () => ({
      BuildingId: buildingId || undefined,
      PeriodYear: filters.year || undefined,
      PeriodMonth: filters.month !== '' ? filters.month : undefined,
      Status: filters.status !== '' ? filters.status : undefined,
      Filter: search || undefined,
    }),
    [buildingId, filters, search],
  );

  const load = useCallback(async () => {
    if (!buildingId) return;
    setError('');
    try {
      const [list, stats] = await Promise.all([
        api.get('/api/app/invoice', { params: { ...invoiceParams(), ...paging(page, pageSize) } }),
        api.get('/api/app/invoice/summary', { params: invoiceParams() }),
      ]);
      setData(list.data);
      setSummary(stats.data);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [buildingId, invoiceParams, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const loadFeeTypes = useCallback(async () => {
    if (!can(P.feeTypes.view)) return;
    try {
      const { data: result } = await api.get('/api/app/fee-type');
      setFeeTypes(result.items ?? []);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [can]);

  useEffect(() => {
    loadFeeTypes();
  }, [loadFeeTypes]);

  async function openDetail(invoice) {
    try {
      const { data: result } = await api.get(`/api/app/invoice/${invoice.id}`);
      setDetail(result);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function generate() {
    try {
      const { data: result } = await api.post('/api/app/invoice/generate', {
        buildingId,
        periodYear: Number(generateForm.year),
        periodMonth: Number(generateForm.month),
        issueDate: generateForm.issueDate || null,
        dueDate: generateForm.dueDate || null,
        feeTypeIds: generateForm.feeTypeIds,
      });
      setGenerateForm(null);
      setNotice(
        t('fees.generateResult', {
          created: result.createdCount,
          skipped: result.skippedCount,
          amount: formatCurrency(result.totalAmount),
        }),
      );
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function recordPayment() {
    try {
      const { data: result } = await api.post(
        `/api/app/invoice/${paymentForm.invoice.id}/record-payment`,
        {
          amount: Number(paymentForm.amount),
          paidAt: paymentForm.paidAt || null,
          method: paymentForm.method,
          reference: paymentForm.reference || null,
        },
      );
      setPaymentForm(null);
      setDetail(result);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function cancelInvoice(invoice) {
    if (!window.confirm(t('fees.confirmCancel', { code: invoice.code }))) return;
    try {
      await api.post(`/api/app/invoice/${invoice.id}/cancel`);
      setDetail(null);
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function saveFeeType() {
    try {
      const payload = { ...feeForm, unitPrice: Number(feeForm.unitPrice) || 0 };
      if (feeForm.id) await api.put(`/api/app/fee-type/${feeForm.id}`, payload);
      else await api.post('/api/app/fee-type', payload);
      setFeeForm(null);
      loadFeeTypes();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function deleteFeeType(feeType) {
    if (!window.confirm(t('fees.confirmDeleteFee', { name: feeType.name }))) return;
    try {
      await api.delete(`/api/app/fee-type/${feeType.id}`);
      loadFeeTypes();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('fees.title')}
        subtitle={t('fees.subtitle')}
        actions={
          tab === 0
            ? can(P.invoices.generate) && (
                <Button
                  variant="contained"
                  startIcon={<PlaylistAddIcon />}
                  disabled={!buildingId}
                  onClick={() =>
                    setGenerateForm({
                      year: currentYear,
                      month: currentMonth,
                      issueDate: '',
                      dueDate: '',
                      feeTypeIds: [],
                    })
                  }
                >
                  {t('fees.generate')}
                </Button>
              )
            : can(P.feeTypes.create) && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setFeeForm({ ...emptyFeeType })}
                >
                  {t('fees.addFeeType')}
                </Button>
              )
        }
      />

      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert severity="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      <Tabs value={tab} onChange={(_, value) => setTab(value)}>
        <Tab label={t('fees.tabInvoices')} />
        {can(P.feeTypes.view) && <Tab label={t('fees.tabFeeTypes')} />}
      </Tabs>

      {tab === 0 && (
        <>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                icon={<ReceiptLongIcon />}
                color="primary"
                label={t('fees.summaryTotal')}
                value={formatCurrency(summary?.totalAmount ?? 0)}
                hint={`${summary?.invoiceCount ?? 0} ${t('fees.tabInvoices').toLowerCase()}`}
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                icon={<PaidIcon />}
                color="success"
                label={t('fees.summaryCollected')}
                value={formatCurrency(summary?.collectedAmount ?? 0)}
                hint={t('fees.collectionRate', { rate: summary?.collectionRate ?? 0 })}
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                icon={<SavingsIcon />}
                color="warning"
                label={t('fees.summaryOutstanding')}
                value={formatCurrency(summary?.outstandingAmount ?? 0)}
              />
            </Grid>
            <Grid item xs={12} sm={6} lg={3}>
              <StatCard
                icon={<WarningAmberIcon />}
                color="error"
                label={t('fees.summaryOverdue')}
                value={summary?.overdueCount ?? 0}
              />
            </Grid>
          </Grid>

          <Paper sx={{ p: 2 }}>
            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
              <BuildingFilter
                value={buildingId}
                onChange={(id) => {
                  setBuildingId(id);
                  setPage(0);
                }}
              />

              <TextField
                select
                size="small"
                label={t('fees.year')}
                value={filters.year}
                onChange={(e) => {
                  setFilters({ ...filters, year: e.target.value });
                  setPage(0);
                }}
                sx={{ minWidth: 120 }}
              >
                {[currentYear, currentYear - 1, currentYear - 2].map((year) => (
                  <MenuItem key={year} value={year}>
                    {year}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                size="small"
                label={t('fees.month')}
                value={filters.month}
                onChange={(e) => {
                  setFilters({ ...filters, month: e.target.value });
                  setPage(0);
                }}
                sx={{ minWidth: 120 }}
              >
                <MenuItem value="">{t('common.all')}</MenuItem>
                {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                  <MenuItem key={month} value={month}>
                    {String(month).padStart(2, '0')}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                size="small"
                label={t('common.status')}
                value={filters.status}
                onChange={(e) => {
                  setFilters({ ...filters, status: e.target.value });
                  setPage(0);
                }}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">{t('common.all')}</MenuItem>
                {statusOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                size="small"
                label={t('common.search')}
                placeholder={t('fees.searchPlaceholder')}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  setPage(0);
                  setSearch(keyword);
                }}
                sx={{ minWidth: 240 }}
              />
            </Stack>
          </Paper>

          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('fees.invoiceCode')}</TableCell>
                  <TableCell>{t('fees.period')}</TableCell>
                  <TableCell>{t('fees.apartment')}</TableCell>
                  <TableCell>{t('fees.payer')}</TableCell>
                  <TableCell align="right">{t('fees.total')}</TableCell>
                  <TableCell align="right">{t('fees.outstanding')}</TableCell>
                  <TableCell>{t('fees.dueDate')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell align="right">{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((invoice) => (
                  <TableRow key={invoice.id} hover>
                    <TableCell>
                      <strong>{invoice.code}</strong>
                    </TableCell>
                    <TableCell>
                      {String(invoice.periodMonth).padStart(2, '0')}/{invoice.periodYear}
                    </TableCell>
                    <TableCell>{invoice.apartmentCode}</TableCell>
                    <TableCell>{invoice.residentName ?? t('common.notAvailable')}</TableCell>
                    <TableCell align="right">{formatCurrency(invoice.totalAmount)}</TableCell>
                    <TableCell align="right">{formatCurrency(invoice.outstanding)}</TableCell>
                    <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                    <TableCell>
                      <StatusChip
                        label={t(`enums.invoiceStatus.${invoice.status}`)}
                        color={InvoiceStatusColor[invoice.status]}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title={t('common.details')}>
                        <IconButton size="small" onClick={() => openDetail(invoice)}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {can(P.invoices.collect) && invoice.outstanding > 0 && invoice.status !== 9 && (
                        <Tooltip title={t('fees.recordPayment')}>
                          <IconButton
                            size="small"
                            color="success"
                            onClick={() =>
                              setPaymentForm({
                                invoice,
                                amount: invoice.outstanding,
                                paidAt: '',
                                method: 1,
                                reference: '',
                              })
                            }
                          >
                            <PaidIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} align="center">
                      {t('common.noData')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <TablePagination
              component="div"
              count={data.totalCount}
              page={page}
              onPageChange={(_, next) => setPage(next)}
              rowsPerPage={pageSize}
              onRowsPerPageChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
              rowsPerPageOptions={[25, 50, 100]}
              labelRowsPerPage={t('common.rowsPerPage')}
            />
          </TableContainer>
        </>
      )}

      {tab === 1 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('fees.feeCode')}</TableCell>
                <TableCell>{t('fees.feeName')}</TableCell>
                <TableCell>{t('fees.calculation')}</TableCell>
                <TableCell align="right">{t('fees.unitPriceLabel')}</TableCell>
                <TableCell>{t('fees.unit')}</TableCell>
                <TableCell align="right">{t('fees.usage')}</TableCell>
                <TableCell>{t('common.status')}</TableCell>
                <TableCell align="right">{t('common.actions')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {feeTypes.map((feeType) => (
                <TableRow key={feeType.id} hover>
                  <TableCell>
                    <strong>{feeType.code}</strong>
                  </TableCell>
                  <TableCell>{feeType.name}</TableCell>
                  <TableCell>{t(`enums.feeCalculation.${feeType.calculation}`)}</TableCell>
                  <TableCell align="right">{formatCurrency(feeType.unitPrice)}</TableCell>
                  <TableCell>{feeType.unit}</TableCell>
                  <TableCell align="right">{feeType.usageCount}</TableCell>
                  <TableCell>
                    <StatusChip
                      label={feeType.isActive ? t('common.active') : t('common.locked')}
                      color={feeType.isActive ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    {can(P.feeTypes.edit) && (
                      <Tooltip title={t('common.edit')}>
                        <IconButton size="small" onClick={() => setFeeForm({ ...feeType })}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {can(P.feeTypes.delete) && (
                      <Tooltip title={t('common.delete')}>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => deleteFeeType(feeType)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {feeTypes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    {t('common.noData')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Invoice detail */}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="md">
        <DialogTitle>{t('fees.invoiceDetail', { code: detail?.code })}</DialogTitle>
        <DialogContent dividers>
          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('fees.apartment')}
              </Typography>
              <Typography>{detail?.apartmentCode}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('fees.period')}
              </Typography>
              <Typography>
                {String(detail?.periodMonth ?? 0).padStart(2, '0')}/{detail?.periodYear}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('fees.dueDate')}
              </Typography>
              <Typography>{formatDate(detail?.dueDate)}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                {t('fees.outstanding')}
              </Typography>
              <Typography fontWeight={700}>{formatCurrency(detail?.outstanding)}</Typography>
            </Box>
          </Stack>

          <Typography variant="subtitle2" gutterBottom>
            {t('fees.items')}
          </Typography>
          <Table size="small" sx={{ mb: 3 }}>
            <TableHead>
              <TableRow>
                <TableCell>{t('fees.feeName')}</TableCell>
                <TableCell align="right">{t('fees.quantity')}</TableCell>
                <TableCell align="right">{t('fees.unitPrice')}</TableCell>
                <TableCell align="right">{t('fees.amount')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {detail?.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell align="right">{item.quantity}</TableCell>
                  <TableCell align="right">{formatCurrency(item.unitPrice)}</TableCell>
                  <TableCell align="right">{formatCurrency(item.amount)}</TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={3} align="right">
                  <strong>{t('common.total')}</strong>
                </TableCell>
                <TableCell align="right">
                  <strong>{formatCurrency(detail?.totalAmount)}</strong>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <Typography variant="subtitle2" gutterBottom>
            {t('fees.payments')}
          </Typography>
          {detail?.payments?.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              {t('fees.noPayments')}
            </Typography>
          )}
          {detail?.payments?.length > 0 && (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('fees.paymentDate')}</TableCell>
                  <TableCell>{t('fees.paymentMethod')}</TableCell>
                  <TableCell>{t('fees.paymentReference')}</TableCell>
                  <TableCell align="right">{t('fees.paymentAmount')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {detail.payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>{formatDate(payment.paidAt)}</TableCell>
                    <TableCell>{t(`enums.paymentMethod.${payment.method}`)}</TableCell>
                    <TableCell>{payment.reference ?? t('common.notAvailable')}</TableCell>
                    <TableCell align="right">{formatCurrency(payment.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions>
          {can(P.invoices.edit) && detail?.status !== 9 && detail?.paidAmount === 0 && (
            <Button color="error" onClick={() => cancelInvoice(detail)}>
              {t('fees.cancelInvoice')}
            </Button>
          )}
          <Box sx={{ flexGrow: 1 }} />
          <Button onClick={() => setDetail(null)}>{t('common.close')}</Button>
          {can(P.invoices.collect) && detail?.outstanding > 0 && detail?.status !== 9 && (
            <Button
              variant="contained"
              onClick={() =>
                setPaymentForm({
                  invoice: detail,
                  amount: detail.outstanding,
                  paidAt: '',
                  method: 1,
                  reference: '',
                })
              }
            >
              {t('fees.recordPayment')}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Record payment */}
      <Dialog open={Boolean(paymentForm)} onClose={() => setPaymentForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{t('fees.recordPayment')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t('fees.paymentAmount')}
              type="number"
              value={paymentForm?.amount ?? 0}
              onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
              helperText={formatCurrency(Number(paymentForm?.amount) || 0)}
            />
            <TextField
              label={t('fees.paymentDate')}
              type="date"
              InputLabelProps={{ shrink: true }}
              value={paymentForm?.paidAt ?? ''}
              onChange={(e) => setPaymentForm({ ...paymentForm, paidAt: e.target.value })}
            />
            <TextField
              select
              label={t('fees.paymentMethod')}
              value={paymentForm?.method ?? 1}
              onChange={(e) => setPaymentForm({ ...paymentForm, method: Number(e.target.value) })}
            >
              {methodOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label={t('fees.paymentReference')}
              value={paymentForm?.reference ?? ''}
              onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPaymentForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={recordPayment}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Generate invoices */}
      <Dialog open={Boolean(generateForm)} onClose={() => setGenerateForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t('fees.generateTitle')}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t('fees.generateHint')}
          </Typography>

          <Stack spacing={2} sx={{ mt: 2 }}>
            <Stack direction="row" spacing={2}>
              <TextField
                select
                fullWidth
                label={t('fees.year')}
                value={generateForm?.year ?? currentYear}
                onChange={(e) => setGenerateForm({ ...generateForm, year: e.target.value })}
              >
                {[currentYear, currentYear - 1].map((year) => (
                  <MenuItem key={year} value={year}>
                    {year}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                fullWidth
                label={t('fees.month')}
                value={generateForm?.month ?? currentMonth}
                onChange={(e) => setGenerateForm({ ...generateForm, month: e.target.value })}
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
                  <MenuItem key={month} value={month}>
                    {String(month).padStart(2, '0')}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                fullWidth
                label={t('fees.issueDate')}
                type="date"
                InputLabelProps={{ shrink: true }}
                value={generateForm?.issueDate ?? ''}
                onChange={(e) => setGenerateForm({ ...generateForm, issueDate: e.target.value })}
              />
              <TextField
                fullWidth
                label={t('fees.dueDate')}
                type="date"
                InputLabelProps={{ shrink: true }}
                value={generateForm?.dueDate ?? ''}
                onChange={(e) => setGenerateForm({ ...generateForm, dueDate: e.target.value })}
              />
            </Stack>

            <Box>
              <Typography variant="subtitle2">{t('fees.feeTypes')}</Typography>
              <Typography variant="caption" color="text.secondary">
                {t('fees.feeTypesHint')}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', mt: 1 }}>
                {feeTypes
                  .filter((feeType) => feeType.isActive)
                  .map((feeType) => (
                    <FormControlLabel
                      key={feeType.id}
                      sx={{ width: 220 }}
                      control={
                        <Checkbox
                          size="small"
                          checked={generateForm?.feeTypeIds.includes(feeType.id) ?? false}
                          onChange={() =>
                            setGenerateForm({
                              ...generateForm,
                              feeTypeIds: generateForm.feeTypeIds.includes(feeType.id)
                                ? generateForm.feeTypeIds.filter((id) => id !== feeType.id)
                                : [...generateForm.feeTypeIds, feeType.id],
                            })
                          }
                        />
                      }
                      label={<Typography variant="body2">{feeType.name}</Typography>}
                    />
                  ))}
              </Box>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGenerateForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={generate}>
            {t('fees.generate')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Fee type form */}
      <Dialog open={Boolean(feeForm)} onClose={() => setFeeForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{feeForm?.id ? t('fees.editFeeType') : t('fees.addFeeType')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t('fees.feeCode')}
              value={feeForm?.code ?? ''}
              onChange={(e) => setFeeForm({ ...feeForm, code: e.target.value })}
              required
            />
            <TextField
              label={t('fees.feeName')}
              value={feeForm?.name ?? ''}
              onChange={(e) => setFeeForm({ ...feeForm, name: e.target.value })}
              required
            />
            <TextField
              select
              label={t('fees.calculation')}
              value={feeForm?.calculation ?? 0}
              onChange={(e) => setFeeForm({ ...feeForm, calculation: Number(e.target.value) })}
            >
              {calculationOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label={t('fees.unitPriceLabel')}
              type="number"
              value={feeForm?.unitPrice ?? 0}
              onChange={(e) => setFeeForm({ ...feeForm, unitPrice: e.target.value })}
              helperText={formatCurrency(Number(feeForm?.unitPrice) || 0)}
            />
            <TextField
              label={t('fees.unit')}
              value={feeForm?.unit ?? ''}
              onChange={(e) => setFeeForm({ ...feeForm, unit: e.target.value })}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={feeForm?.isActive ?? true}
                  onChange={(e) => setFeeForm({ ...feeForm, isActive: e.target.checked })}
                />
              }
              label={t('common.active')}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFeeForm(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={saveFeeType}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
