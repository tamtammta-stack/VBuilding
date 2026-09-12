import ApartmentIcon from '@mui/icons-material/Apartment';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import GroupsIcon from '@mui/icons-material/Groups';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import { Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/StatCard';

/**
 * The four counting tiles. A tile is clickable only when `links` carries a handler for it, so the
 * permission gate stays in the page and this component only asks whether it was given one.
 */
export default function DashboardStatCards({ stats, links }) {
  const { t } = useTranslation();

  const tiles = [
    {
      key: 'buildings',
      icon: <ApartmentIcon />,
      color: 'primary',
      label: t('dashboard.buildings'),
      value: stats.buildings,
    },
    {
      key: 'apartments',
      icon: <MeetingRoomIcon />,
      color: 'secondary',
      label: t('dashboard.apartments'),
      value: stats.apartments,
    },
    {
      key: 'residents',
      icon: <GroupsIcon />,
      color: 'success',
      label: t('dashboard.residents'),
      value: stats.residents,
    },
    {
      key: 'vehicles',
      icon: <DirectionsCarIcon />,
      color: 'warning',
      label: t('dashboard.vehicles'),
      value: stats.vehicles,
    },
  ];

  return (
    <Grid container spacing={2}>
      {tiles.map(({ key, ...tile }) => (
        <Grid item xs={12} sm={6} lg={3} key={key}>
          <StatCard {...tile} onClick={links[key]} />
        </Grid>
      ))}
    </Grid>
  );
}
