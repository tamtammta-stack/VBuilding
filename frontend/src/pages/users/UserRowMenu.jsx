import BlockIcon from '@mui/icons-material/Block';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import KeyIcon from '@mui/icons-material/Key';
import SecurityIcon from '@mui/icons-material/Security';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { P } from '../../api/permissions';
import { useAuth } from '../../context/AuthContext';

/**
 * The row menu of the accounts table.
 *
 * `actions` holds one `(user) => void` per entry. Locking and deleting are hidden for the
 * signed-in account: an administrator who locks themselves out cannot undo it from here.
 */
export default function UserRowMenu({ menu, onClose, actions }) {
  const { t } = useTranslation();
  const { can, user: currentUser } = useAuth();

  // The menu is rendered closed with no user in it, hence the empty fallback.
  const user = menu?.user ?? {};
  const isSelf = user.id === currentUser?.id;

  const run = (action) => () => {
    onClose();
    action(user);
  };

  return (
    <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={onClose}>
      {can(P.users.edit) && (
        <MenuItem onClick={run(actions.assignRoles)}>
          <ListItemIcon>
            <SecurityIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('users.assignRoles')}</ListItemText>
        </MenuItem>
      )}

      {can(P.users.managePermissions) && (
        <MenuItem onClick={run(actions.editPermissions)}>
          <ListItemIcon>
            <ShieldOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('permissions.drawerTitle')}</ListItemText>
        </MenuItem>
      )}

      {can(P.users.edit) && (
        <MenuItem onClick={run(actions.resetPassword)}>
          <ListItemIcon>
            <KeyIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('users.resetPassword')}</ListItemText>
        </MenuItem>
      )}

      {can(P.users.edit) && !isSelf && (
        <MenuItem onClick={run(actions.toggleActive)}>
          <ListItemIcon>
            {user.isActive ? (
              <BlockIcon fontSize="small" />
            ) : (
              <CheckCircleOutlineIcon fontSize="small" />
            )}
          </ListItemIcon>
          <ListItemText>{user.isActive ? t('users.deactivate') : t('users.activate')}</ListItemText>
        </MenuItem>
      )}

      {can(P.users.delete) && !isSelf && (
        <MenuItem onClick={run(actions.remove)}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText primaryTypographyProps={{ color: 'error' }}>
            {t('common.delete')}
          </ListItemText>
        </MenuItem>
      )}
    </Menu>
  );
}
