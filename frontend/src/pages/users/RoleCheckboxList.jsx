import { Checkbox, FormControlLabel, FormGroup } from '@mui/material';

/** The role picker shared by the create-user and the assign-roles dialogs. */
export default function RoleCheckboxList({ roles, selectedNames, onChange }) {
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
          label={role.name}
        />
      ))}
    </FormGroup>
  );
}
