import { Box, Card, CardContent, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompact } from '../../api/enums';
import { formatCurrency } from '../../utils/format';
import { chartTooltipStyle } from './dashboardStats';

/** What was collected over the last few months. `data` comes from `recentRevenue`. */
export default function RevenueTrendChart({ data }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('reports.monthlyRevenue')}
        </Typography>

        <Box sx={{ height: 210 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.palette.primary.main} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={theme.palette.primary.main} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={theme.palette.divider}
                vertical={false}
              />
              <XAxis dataKey="label" stroke={theme.palette.text.secondary} fontSize={12} />
              <YAxis
                stroke={theme.palette.text.secondary}
                fontSize={12}
                width={60}
                tickFormatter={formatCompact}
              />
              <ChartTooltip
                formatter={(value) => formatCurrency(value, i18n.language)}
                contentStyle={chartTooltipStyle(theme.palette)}
              />
              <Area
                type="monotone"
                dataKey="collected"
                name={t('reports.collected')}
                stroke={theme.palette.primary.main}
                strokeWidth={2}
                fill="url(#revenueFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      </CardContent>
    </Card>
  );
}
