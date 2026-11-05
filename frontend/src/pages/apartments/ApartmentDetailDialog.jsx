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
import { cardsLabel, statusLabel } from './apartmentRules';

/** What the dialog renders while it animates closed and has no apartment to show any more. */
const NO_APARTMENT = { status: 0, residents: [], vehicles: [], pets: [] };

/** One apartment in full: its summary line, who lives there, what they park and any pets. */
export default function ApartmentDetailDialog({ apartment, open, onClose }) {
  const { t } = useTranslation();

  const { residents, vehicles, pets, ...subject } = apartment ?? NO_APARTMENT;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        {t('apartments.detailTitle', {
          code: subject.code,
          building: subject.buildingName,
        })}
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 2 }}>
          {t('apartments.summary', {
            floor: subject.floorName,
            area: subject.area,
            bedrooms: subject.bedroomCount,
            status: statusLabel(subject.status, t),
          })}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {cardsSummary(subject.cards, t)}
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

/** "Cards issued: Elevator 2 · Car 1", or a plain "none" line when the apartment holds no card. */
function cardsSummary(cards, t) {
  const label = cardsLabel(cards, t);
  return label ? t('apartments.cardsSummary', { cards: label }) : t('apartments.noCards');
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
      render: (vehicle) => vehicle.residentName ?? vehicle.ownerName ?? t('common.notAvailable'),
    },
    {
      key: 'cardNumber',
      label: t('apartments.card'),
      render: (vehicle) => vehicle.cardNumber ?? t('common.notAvailable'),
    },
  ];

  return <DataTable columns={columns} rows={vehicles} size="small" />;
}
