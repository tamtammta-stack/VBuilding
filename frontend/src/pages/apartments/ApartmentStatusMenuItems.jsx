import { ListSubheader, MenuItem } from '@mui/material';
import { OccupiedApartmentStatusValues, VACANT_APARTMENT_STATUS } from '../../api/enums';
import { OCCUPIED_FILTER } from './apartmentRules';

const INDENTED = { pl: 4 };

/**
 * The status choices as management thinks of them: vacant, or occupied in one of three ways.
 *
 * A plain function rather than a component because a MUI Select only recognises the items it
 * finds directly among its children; wrapped in a component they would stop matching the value.
 * `withOccupiedAll` adds the "any kind" choice the list filter has and the edit form has not.
 */
export function apartmentStatusMenuItems(t, { withOccupiedAll = false } = {}) {
  return [
    <MenuItem key={VACANT_APARTMENT_STATUS} value={VACANT_APARTMENT_STATUS}>
      {t(`enums.apartmentStatus.${VACANT_APARTMENT_STATUS}`)}
    </MenuItem>,
    withOccupiedAll ? (
      <MenuItem key={OCCUPIED_FILTER} value={OCCUPIED_FILTER}>
        {t('apartments.occupiedAll')}
      </MenuItem>
    ) : (
      <ListSubheader key="occupied">{t('apartments.occupied')}</ListSubheader>
    ),
    ...OccupiedApartmentStatusValues.map((value) => (
      <MenuItem key={value} value={value} sx={INDENTED}>
        {t(`enums.apartmentStatus.${value}`)}
      </MenuItem>
    )),
  ];
}
