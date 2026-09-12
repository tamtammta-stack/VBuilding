import AssignmentIcon from '@mui/icons-material/Assignment';
import PercentIcon from '@mui/icons-material/Percent';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { Card, CardContent, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/StatCard';

/**
 * How the case desk performed over the same period as the revenue blocks.
 * `cases` is the sub-object of the overview and is undefined until the API answers.
 */
export default function CaseHighlights({ cases }) {
  const { t } = useTranslation();

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('reports.casesTitle')}
        </Typography>

        <Stack spacing={2} sx={{ mt: 1 }}>
          <StatCard
            icon={<AssignmentIcon />}
            color="primary"
            label={t('cases.total')}
            value={cases?.totalCount ?? 0}
            hint={`${cases?.completedCount ?? 0} ${t('cases.completed').toLowerCase()}`}
          />
          <StatCard
            icon={<PercentIcon />}
            color="success"
            label={t('reports.slaCompliance')}
            value={`${cases?.slaComplianceRate ?? 0}%`}
            hint={`${cases?.overdueCount ?? 0} ${t('cases.overdue').toLowerCase()}`}
          />
          <StatCard
            icon={<ScheduleIcon />}
            color="warning"
            label={t('reports.averageResolution')}
            value={t('reports.hours', { value: cases?.averageResolutionHours ?? 0 })}
          />
        </Stack>
      </CardContent>
    </Card>
  );
}
