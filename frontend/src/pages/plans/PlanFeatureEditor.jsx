import {
  Checkbox,
  Divider,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { TOGGLE_OFF, TOGGLE_ON, UNLIMITED_VALUE, isUnlimited } from '../../api/features';
import { FEATURE_KIND } from './planRules';

/** Unchecking "unlimited" has to leave a real ceiling behind for the box to show. */
const FIRST_LIMIT = '0';

/**
 * What the plan actually promises, one row per feature: a switch for the modules, a number with an
 * unlimited checkbox for the ceilings.
 *
 * An unlimited row empties and disables its box rather than showing `-1`, so nobody has to know
 * that `-1` is how the backend spells "no ceiling".
 */
export default function PlanFeatureEditor({ rows, onChange }) {
  const { t } = useTranslation();

  const renderToggle = (row) => (
    <Switch
      checked={row.value === TOGGLE_ON}
      onChange={(event) => onChange(row.name, event.target.checked ? TOGGLE_ON : TOGGLE_OFF)}
    />
  );

  const renderNumber = (row) => {
    const unlimited = isUnlimited(row.value);

    return (
      <Stack direction="row" spacing={1} alignItems="center">
        <TextField
          size="small"
          type="number"
          disabled={unlimited}
          value={unlimited ? '' : row.value}
          placeholder={t('plans.unlimited')}
          onChange={(event) => onChange(row.name, event.target.value)}
          inputProps={{ min: 0 }}
          sx={{ width: 110 }}
        />
        <FormControlLabel
          label={t('plans.unlimited')}
          control={
            <Checkbox
              checked={unlimited}
              onChange={(event) =>
                onChange(row.name, event.target.checked ? UNLIMITED_VALUE : FIRST_LIMIT)
              }
            />
          }
        />
      </Stack>
    );
  };

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">{t('plans.features')}</Typography>
      <Divider />

      {rows.map((row) => (
        <Stack
          key={row.name}
          direction="row"
          spacing={2}
          alignItems="center"
          justifyContent="space-between"
        >
          <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0 }}>
            {t(row.labelKey)}
          </Typography>

          {row.kind === FEATURE_KIND.toggle ? renderToggle(row) : renderNumber(row)}
        </Stack>
      ))}
    </Stack>
  );
}
