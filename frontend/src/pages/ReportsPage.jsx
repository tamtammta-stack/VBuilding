import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import BuildIcon from '@mui/icons-material/Build';
import DownloadIcon from '@mui/icons-material/Download';
import PaidIcon from '@mui/icons-material/Paid';
import PercentIcon from '@mui/icons-material/Percent';
import SavingsIcon from '@mui/icons-material/Savings';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { errorMessage } from '../api/client';
import BuildingFilter from '../components/BuildingFilter';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { formatCompact, formatCurrency } from '../api/enums';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const currentYear = new Date().getFullYear();

export default function ReportsPage() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const theme = useTheme();

  const [year, setYear] = useState(currentYear);
  const [buildingId, setBuildingId] = useState(null);
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');

  // Slices of the doughnut, cycling through a few tints of the accent colour.
  const pieColors = [
    theme.palette.primary.main,
    theme.palette.success.main,
    theme.palette.warning.main,
    theme.palette.info?.main ?? theme.palette.secondary.main,
    theme.palette.error.main,
  ];

  const load = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/api/app/report/overview', {
        params: { year, buildingId: buildingId || undefined },
      });
      setOverview(data);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [year, buildingId]);

  useEffect(() => {
    load();
  }, [load]);

  async function exportExcel() {
    try {
      const response = await api.get('/api/reports/export', {
        params: { year, buildingId: buildingId || undefined },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `vbuilding-report-${year}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const monthlyData = (overview?.monthlyRevenue ?? []).map((row) => ({
    label: String(row.month).padStart(2, '0'),
    total: row.totalAmount,
    collected: row.collectedAmount,
  }));

  const hasData = (overview?.totalRevenue ?? 0) > 0;

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        actions={
          can(P.reports.export) && (
            <Button variant="contained" startIcon={<DownloadIcon />} onClick={exportExcel}>
              {t('reports.export')}
            </Button>
          )
        }
      />

      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <TextField
            select
            size="small"
            label={t('reports.year')}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            sx={{ minWidth: 140 }}
          >
            {[currentYear, currentYear - 1, currentYear - 2].map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>

          <BuildingFilter allowAll value={buildingId} onChange={setBuildingId} />
        </Stack>
      </Paper>

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<PaidIcon />}
            color="primary"
            label={t('reports.totalRevenue')}
            value={formatCurrency(overview?.totalRevenue ?? 0)}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<SavingsIcon />}
            color="success"
            label={t('reports.collected')}
            value={formatCurrency(overview?.collectedRevenue ?? 0)}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<SavingsIcon />}
            color="warning"
            label={t('reports.outstanding')}
            value={formatCurrency(overview?.outstandingRevenue ?? 0)}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<PercentIcon />}
            color="secondary"
            label={t('reports.collectionRate')}
            value={`${overview?.collectionRate ?? 0}%`}
          />
        </Grid>
      </Grid>

      {!hasData && <Alert severity="info">{t('reports.noData')}</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} lg={8}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                {t('reports.monthlyRevenue')}
              </Typography>
              <Box sx={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} vertical={false} />
                    <XAxis dataKey="label" stroke={theme.palette.text.secondary} fontSize={12} />
                    <YAxis
                      stroke={theme.palette.text.secondary}
                      fontSize={12}
                      tickFormatter={formatCompact}
                      width={70}
                    />
                    <ChartTooltip
                      formatter={(value) => formatCurrency(value)}
                      contentStyle={{
                        background: theme.palette.background.paper,
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: 12,
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="total"
                      name={t('reports.totalRevenue')}
                      fill={theme.palette.primary.main}
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="collected"
                      name={t('reports.collected')}
                      fill={theme.palette.success.main}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                {t('reports.revenueStructure')}
              </Typography>
              <Box sx={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={overview?.revenueByFeeType ?? []}
                      dataKey="amount"
                      nameKey="feeTypeName"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                    >
                      {(overview?.revenueByFeeType ?? []).map((entry, index) => (
                        <Cell key={entry.feeTypeId} fill={pieColors[index % pieColors.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      formatter={(value) => formatCurrency(value)}
                      contentStyle={{
                        background: theme.palette.background.paper,
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: 12,
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} lg={8}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                {t('reports.topBuildings')}
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>{t('reports.building')}</TableCell>
                    <TableCell align="right">{t('reports.totalRevenue')}</TableCell>
                    <TableCell align="right">{t('reports.collected')}</TableCell>
                    <TableCell align="right">{t('reports.outstanding')}</TableCell>
                    <TableCell align="right">{t('reports.collectionRate')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(overview?.topBuildings ?? []).map((building, index) => (
                    <TableRow key={building.buildingId}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell>{building.buildingName}</TableCell>
                      <TableCell align="right">{formatCurrency(building.totalAmount)}</TableCell>
                      <TableCell align="right">{formatCurrency(building.collectedAmount)}</TableCell>
                      <TableCell align="right">{formatCurrency(building.outstandingAmount)}</TableCell>
                      <TableCell align="right">{building.collectionRate}%</TableCell>
                    </TableRow>
                  ))}
                  {(overview?.topBuildings ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        {t('common.noData')}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                {t('reports.maintenanceTitle')}
              </Typography>

              <Stack spacing={2} sx={{ mt: 1 }}>
                <StatCard
                  icon={<BuildIcon />}
                  color="primary"
                  label={t('maintenance.total')}
                  value={overview?.maintenance?.totalCount ?? 0}
                  hint={`${overview?.maintenance?.completedCount ?? 0} ${t('maintenance.completed').toLowerCase()}`}
                />
                <StatCard
                  icon={<PercentIcon />}
                  color="success"
                  label={t('reports.slaCompliance')}
                  value={`${overview?.maintenance?.slaComplianceRate ?? 0}%`}
                  hint={`${overview?.maintenance?.overdueCount ?? 0} ${t('maintenance.overdue').toLowerCase()}`}
                />
                <StatCard
                  icon={<BuildIcon />}
                  color="warning"
                  label={t('reports.averageResolution')}
                  value={t('reports.hours', { value: overview?.maintenance?.averageResolutionHours ?? 0 })}
                />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
