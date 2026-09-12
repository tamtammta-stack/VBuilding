import DownloadIcon from '@mui/icons-material/Download';
import { Alert, Button, Grid, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { F } from '../../api/features';
import { P } from '../../api/permissions';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useNotice } from '../../hooks';
import CaseHighlights from './CaseHighlights';
import MonthlyRevenueChart from './MonthlyRevenueChart';
import {
  CURRENT_YEAR,
  hasReportData,
  monthlySeries,
  rankedBuildings,
  revenueSlices,
} from './reportCharts';
import ReportFilters from './ReportFilters';
import ReportSummaryCards from './ReportSummaryCards';
import RevenueStructureChart from './RevenueStructureChart';
import TopBuildingsTable from './TopBuildingsTable';
import { useReportOverview } from './useReportOverview';

/** Revenue, collection rate and case-handling performance for one year and one building. */
export default function ReportsPage() {
  const { t } = useTranslation();
  const { can, hasFeature } = useAuth();
  const notice = useNotice();

  const [year, setYear] = useState(CURRENT_YEAR);
  const [buildingId, setBuildingId] = useState(null);

  const { overview, exportExcel } = useReportOverview({ year, buildingId, notice });

  // Reading the report and taking it away are billed apart, so the export button needs the module
  // as well as the permission; without it there is nothing to disable, only nothing to offer.
  const exportAction = can(P.reports.export) && hasFeature(F.modules.reportExport) && (
    <Button variant="contained" startIcon={<DownloadIcon />} onClick={exportExcel}>
      {t('reports.export')}
    </Button>
  );

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        actions={exportAction}
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <ReportFilters
        year={year}
        onYearChange={setYear}
        buildingId={buildingId}
        onBuildingChange={setBuildingId}
      />

      <ReportSummaryCards overview={overview} />

      {!hasReportData(overview) && <Alert severity="info">{t('reports.noData')}</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} lg={8}>
          <MonthlyRevenueChart data={monthlySeries(overview)} />
        </Grid>
        <Grid item xs={12} lg={4}>
          <RevenueStructureChart slices={revenueSlices(overview)} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} lg={8}>
          <TopBuildingsTable buildings={rankedBuildings(overview)} />
        </Grid>
        <Grid item xs={12} lg={4}>
          <CaseHighlights cases={overview?.cases} />
        </Grid>
      </Grid>
    </Stack>
  );
}
