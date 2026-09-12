import { Box, Card, CardContent, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
} from 'recharts';
import { formatCurrency } from '../../utils/format';
import { chartTooltipStyle, sliceColors } from './reportCharts';

/** Which fee types the year's revenue came from. `slices` comes from `revenueSlices`. */
export default function RevenueStructureChart({ slices }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const colors = sliceColors(theme.palette);

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('reports.revenueStructure')}
        </Typography>

        <Box sx={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="amount"
                nameKey="feeTypeName"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
              >
                {slices.map((slice, index) => (
                  <Cell key={slice.feeTypeId} fill={colors[index % colors.length]} />
                ))}
              </Pie>
              <ChartTooltip
                formatter={(value) => formatCurrency(value, i18n.language)}
                contentStyle={chartTooltipStyle(theme.palette)}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Box>
      </CardContent>
    </Card>
  );
}
