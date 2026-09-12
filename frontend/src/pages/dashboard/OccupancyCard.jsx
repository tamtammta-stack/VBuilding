import { Box, Card, CardContent, LinearProgress, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

/**
 * How full the managed buildings are. The page hides the card entirely when the occupancy cannot
 * be worked out, so `rate` is always a number here.
 */
export default function OccupancyCard({ rate, occupied, total }) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('dashboard.occupancy')}
        </Typography>

        <Stack direction="row" spacing={2} alignItems="center">
          <Typography variant="h4">{rate}%</Typography>
          <Box sx={{ flexGrow: 1 }}>
            <LinearProgress
              variant="determinate"
              value={rate}
              sx={{ height: 10, borderRadius: 5 }}
            />
            <Typography variant="caption" color="text.secondary">
              {t('dashboard.occupancyHint', { occupied, total })}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
