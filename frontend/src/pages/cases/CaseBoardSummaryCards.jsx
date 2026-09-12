import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import ScheduleIcon from '@mui/icons-material/Schedule';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import { Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/StatCard';

/** The four counters above the coordination list, computed over the whole filtered set. */
export default function CaseBoardSummaryCards({ counters }) {
  const { t } = useTranslation();

  const tiles = [
    {
      key: 'open',
      icon: <WorkOutlineIcon />,
      color: 'primary',
      label: t('cases.openCount'),
      value: counters.openCount,
    },
    {
      key: 'slaBreached',
      icon: <ScheduleIcon />,
      color: 'error',
      label: t('cases.slaBreachedCount'),
      value: counters.slaBreachedCount,
    },
    {
      key: 'emergency',
      icon: <PriorityHighIcon />,
      color: 'warning',
      label: t('cases.emergencyCount'),
      value: counters.emergencyCount,
    },
    {
      key: 'resolvedToday',
      icon: <CheckCircleIcon />,
      color: 'success',
      label: t('cases.resolvedToday'),
      value: counters.resolvedTodayCount,
    },
  ];

  return (
    <Grid container spacing={2}>
      {tiles.map(({ key, ...tile }) => (
        <Grid item xs={12} sm={6} lg={3} key={key}>
          <StatCard {...tile} />
        </Grid>
      ))}
    </Grid>
  );
}
