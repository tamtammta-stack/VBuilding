import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import RoleCheckboxList from './RoleCheckboxList';

/**
 * Replaces the roles of one account. `target` carries the roles the server reported when the
 * menu entry was clicked, so the boxes never start from a stale list.
 */
export default function AssignRolesDialog({ open, target, roles, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [roleNames, setRoleNames] = useState([]);

  useEffect(() => {
    if (target) setRoleNames(target.roleNames);
  }, [target]);

  return (
    <FormDialog
      open={open}
      title={t('users.rolesOf', { name: target?.user.userName })}
      onClose={onClose}
      onSubmit={() => onSubmit(roleNames)}
      maxWidth="xs"
    >
      <RoleCheckboxList roles={roles} selectedNames={roleNames} onChange={setRoleNames} />
    </FormDialog>
  );
}
