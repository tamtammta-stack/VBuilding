import { Box, Card, CardActionArea, CardContent, Stack, Typography } from '@mui/material';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { alpha } from '@mui/material/styles';

/**
 * Metric tile used on the dashboard and module screens:
 * a soft tinted icon square, the number, and an optional trend line underneath.
 */
export default function StatCard({ icon, label, value, hint, trend, color = 'primary', onClick }) {
  const trendUp = trend != null && trend >= 0;

  const content = (
    <CardContent sx={{ p: 2.5 }}>
      <Stack direction="row" spacing={2} alignItems="flex-start">
        <Box
          sx={{
            width: 48,
            height: 48,
            flexShrink: 0,
            borderRadius: 2.5,
            display: 'grid',
            placeItems: 'center',
            color: `${color}.main`,
            bgcolor: (theme) => alpha(theme.palette[color].main, theme.palette.mode === 'dark' ? 0.18 : 0.12),
          }}
        >
          {icon}
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" noWrap>
            {label}
          </Typography>
          <Typography variant="h5" sx={{ my: 0.25 }}>
            {value ?? '—'}
          </Typography>

          {(hint || trend != null) && (
            <Stack direction="row" spacing={0.5} alignItems="center">
              {trend != null &&
                (trendUp ? (
                  <ArrowUpwardIcon sx={{ fontSize: 14, color: 'success.main' }} />
                ) : (
                  <ArrowDownwardIcon sx={{ fontSize: 14, color: 'error.main' }} />
                ))}
              <Typography
                variant="caption"
                color={trend != null ? (trendUp ? 'success.main' : 'error.main') : 'text.secondary'}
              >
                {trend != null ? `${Math.abs(trend)}% ` : ''}
                {hint}
              </Typography>
            </Stack>
          )}
        </Box>
      </Stack>
    </CardContent>
  );

  return (
    <Card sx={{ height: '100%' }}>
      {onClick ? <CardActionArea onClick={onClick}>{content}</CardActionArea> : content}
    </Card>
  );
}
