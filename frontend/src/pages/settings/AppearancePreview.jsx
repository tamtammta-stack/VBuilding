import {
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

/**
 * Invented rows: the preview shows what the theme does to a table, so it must not depend on data
 * the user may not be allowed to read. `status` indexes `enums.apartmentStatus`.
 */
const SAMPLE_ROWS = [
  { code: 'A01.01', status: 0, color: 'default' },
  { code: 'A01.02', status: 1, color: 'success' },
  { code: 'A02.03', status: 2, color: 'default' },
];

/**
 * Live preview of the current preferences.
 *
 * It renders plain MUI components rather than the app's shared ones on purpose: what is being
 * previewed is the theme itself, so the closer to bare components the more honest the sample.
 */
export default function AppearancePreview() {
  const { t } = useTranslation();

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('settings.preview')}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {t('settings.previewHint')}
        </Typography>

        <Stack direction="row" spacing={1} sx={{ my: 2 }}>
          <Button variant="contained">{t('settings.sampleButton')}</Button>
          <Button variant="outlined">{t('common.cancel')}</Button>
          <Chip color="success" label={t('settings.sampleChip')} />
        </Stack>

        <Typography variant="caption" color="text.secondary">
          {t('settings.sampleTable')}
        </Typography>

        <Table size="small" sx={{ mt: 1 }}>
          <TableHead>
            <TableRow>
              <TableCell>{t('apartments.code')}</TableCell>
              <TableCell>{t('common.status')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {SAMPLE_ROWS.map((row) => (
              <TableRow key={row.code}>
                <TableCell>{row.code}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={t(`enums.apartmentStatus.${row.status}`)}
                    color={row.color}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
