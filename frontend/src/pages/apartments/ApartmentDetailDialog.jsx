import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';

const VACANT_STATUS = 0;

/** One apartment in full: its summary line, who lives there, what they park and any pets. */
export default function ApartmentDetailDialog({ apartment, open, onClose }) {
  const { t } = useTranslation();

  const residents = apartment?.residents ?? [];
  const vehicles = apartment?.vehicles ?? [];
  const pets = apartment?.pets ?? [];

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        {t('apartments.detailTitle', {
          code: apartment?.code,
          building: apartment?.buildingName,
        })}
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 2 }}>
          {t('apartments.summary', {
            floor: apartment?.floorName,
            area: apartment?.area,
            bedrooms: apartment?.bedroomCount,
            status: t(`enums.apartmentStatus.${apartment?.status ?? VACANT_STATUS}`),
          })}
        </Typography>

        <Typography variant="subtitle2" fontWeight={700}>
          {t('apartments.residentsCount', { count: residents.length })}
        </Typography>
        <Box sx={{ mb: 2 }}>
          <ResidentList residents={residents} />
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" fontWeight={700}>
          {t('apartments.vehiclesCount', { count: vehicles.length })}
        </Typography>
        <VehicleList vehicles={vehicles} />

        {pets.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" fontWeight={700}>
              {t('apartments.pets')}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
              {pets.map((pet) => (
                <Chip key={pet.id} label={`${pet.name} (${pet.species})`} size="small" />
              ))}
            </Stack>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** Who lives in the apartment, the primary contact first-class enough to be flagged inline. */
function ResidentList({ residents }) {
  const { t } = useTranslation();

  const columns = [
    {
      key: 'fullName',
      label: t('residents.fullName'),
      render: (resident) => (
        <>
          {resident.fullName}
          {resident.isPrimaryContact && (
            <Chip size="small" label={t('residents.primaryContact')} sx={{ ml: 1 }} />
          )}
        </>
      ),
    },
    {
      key: 'type',
      label: t('residents.type'),
      render: (resident) => t(`enums.residentType.${resident.type}`),
    },
    { key: 'phone', label: t('residents.phone') },
    {
      key: 'userName',
      label: t('apartments.appAccount'),
      render: (resident) => resident.userName ?? t('common.notAvailable'),
    },
  ];

  return <DataTable columns={columns} rows={residents} size="small" />;
}

/** The vehicles registered to the apartment, whoever of its residents owns them. */
function VehicleList({ vehicles }) {
  const { t } = useTranslation();

  const columns = [
    { key: 'plateNumber', label: t('vehicles.plateNumber') },
    {
      key: 'type',
      label: t('vehicles.type'),
      render: (vehicle) => t(`enums.vehicleType.${vehicle.type}`),
    },
    {
      key: 'residentName',
      label: t('apartments.owner'),
      render: (vehicle) => vehicle.residentName ?? t('common.notAvailable'),
    },
    {
      key: 'cardNumber',
      label: t('apartments.card'),
      render: (vehicle) => vehicle.cardNumber ?? t('common.notAvailable'),
    },
  ];

  return <DataTable columns={columns} rows={vehicles} size="small" />;
}
