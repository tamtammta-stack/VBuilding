import { Card, CardContent, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import { formatCurrency } from '../../utils/format';

/** The buildings that billed the most this year. `buildings` comes from `rankedBuildings`. */
export default function TopBuildingsTable({ buildings }) {
  const { t, i18n } = useTranslation();
  const money = (value) => formatCurrency(value, i18n.language);

  const columns = [
    // The position is not a translatable word, and the ranking is what the table is sorted by.
    { key: 'rank', label: '#' },
    { key: 'buildingName', label: t('reports.building') },
    {
      key: 'totalAmount',
      label: t('reports.totalRevenue'),
      align: 'right',
      render: (building) => money(building.totalAmount),
    },
    {
      key: 'collectedAmount',
      label: t('reports.collected'),
      align: 'right',
      render: (building) => money(building.collectedAmount),
    },
    {
      key: 'outstandingAmount',
      label: t('reports.outstanding'),
      align: 'right',
      render: (building) => money(building.outstandingAmount),
    },
    {
      key: 'collectionRate',
      label: t('reports.collectionRate'),
      align: 'right',
      render: (building) => `${building.collectionRate}%`,
    },
  ];

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('reports.topBuildings')}
        </Typography>

        <DataTable
          columns={columns}
          rows={buildings}
          getRowKey={(building) => building.buildingId}
          size="small"
        />
      </CardContent>
    </Card>
  );
}
