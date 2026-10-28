import { Checkbox, FormControlLabel, FormGroup } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { roleLabel } from '../../utils/roles';

/** The role picker shared by the create-user and the assign-roles dialogs. */
export default function RoleCheckboxList({ roles, selectedNames, onChange }) {
  const { t } = useTranslation();
  const withToggled = (name) =>
    selectedNames.includes(name)
      ? selectedNames.filter((other) => other !== name)
      : [...selectedNames, name];

  return (
    <FormGroup>
      {roles.map((role) => (
        <FormControlLabel
          key={role.id}
          control={
            <Checkbox
              checked={selectedNames.includes(role.name)}
              onChange={() => onChange(withToggled(role.name))}
            />
          }
          label={roleLabel(t, role.name)}
        />
      ))}
    </FormGroup>
  );
}
