import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import { useAuth } from '../../context/AuthContext';
import AssignRolesDialog from './AssignRolesDialog';
import CreateUserDialog from './CreateUserDialog';
import { DIALOG } from './dialogKinds';
import InviteUsersDialog from './InviteUsersDialog';
import ResetPasswordDialog from './ResetPasswordDialog';
import UserPermissionsDrawer from './UserPermissionsDrawer';

/**
 * Every dialog of the users screen, and what each of them does with what it collected.
 *
 * `dialog` is the open one — `{ kind, ...payload }` — or null. Each dialog closes only when its
 * action succeeded, so a rejected request leaves the typed values on screen.
 */
export default function UserDialogs({ dialog, onClose, users, lookups, notice, onInvited }) {
  const { t } = useTranslation();
  const { can } = useAuth();

  const isOpen = (kind) => dialog?.kind === kind;
  const openOne = (kind) => (isOpen(kind) ? dialog : null);

  // These two reject with the server's error, which their dialog shows next to the fields.
  async function handleCreate(form) {
    await users.create(form);
    onClose();
  }

  async function handleRolesAssigned(roleNames) {
    if (await users.assignRoles(dialog.user, roleNames)) onClose();
  }

  async function handlePasswordReset(password) {
    await users.resetPassword(dialog.user, password);
    onClose();
  }

  function handlePermissionsClosed(saved) {
    onClose();
    if (saved) notice.showSuccess(t('permissions.saved'));
  }

  return (
    <>
      <CreateUserDialog
        open={isOpen(DIALOG.create)}
        roles={lookups.roles}
        onClose={onClose}
        onSubmit={handleCreate}
      />

      <AssignRolesDialog
        open={isOpen(DIALOG.roles)}
        target={openOne(DIALOG.roles)}
        roles={lookups.roles}
        onClose={onClose}
        onSubmit={handleRolesAssigned}
      />

      <ResetPasswordDialog
        open={isOpen(DIALOG.password)}
        onClose={onClose}
        onSubmit={handlePasswordReset}
      />

      <UserPermissionsDrawer
        open={isOpen(DIALOG.permissions)}
        user={openOne(DIALOG.permissions)?.user ?? null}
        users={users.items}
        editable={can(P.users.managePermissions)}
        onClose={handlePermissionsClosed}
      />

      <InviteUsersDialog
        open={isOpen(DIALOG.invite)}
        onClose={onClose}
        onInvited={onInvited}
        roles={lookups.roles}
        buildings={lookups.buildings}
      />
    </>
  );
}
