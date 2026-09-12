import { Box, Card, CardContent, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompact } from '../../api/enums';
import { formatCurrency } from '../../utils/format';
import { chartTooltipStyle } from './reportCharts';

/** Billed against collected, month by month. `data` comes from `monthlySeries`. */
export default function MonthlyRevenueChart({ data }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('reports.monthlyRevenue')}
        </Typography>

        <Box sx={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={theme.palette.divider}
                vertical={false}
              />
              <XAxis dataKey="label" stroke={theme.palette.text.secondary} fontSize={12} />
              <YAxis
                stroke={theme.palette.text.secondary}
                fontSize={12}
                tickFormatter={formatCompact}
                width={70}
              />
              <ChartTooltip
                formatter={(value) => formatCurrency(value, i18n.language)}
                contentStyle={chartTooltipStyle(theme.palette)}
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
  );
}
