import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Box, Checkbox, IconButton, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../components/DataTable';
import StatusPill from '../../components/StatusPill';
import UserAvatar from '../../components/UserAvatar';
import { formatDate } from '../../utils/format';
import UserRoleChips from './UserRoleChips';

/** The accounts tab. `users` is the whole `useUserList` result: rows, selection and paging. */
export default function UserTable({ users, pagination, onOpenMenu }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || 'vi';

  const columns = [
    {
      key: 'select',
      padding: 'checkbox',
      label: (
        <Checkbox
          size="small"
          checked={users.isAllSelected}
          indeterminate={users.selectedIds.length > 0 && !users.isAllSelected}
          onChange={users.toggleAllSelected}
        />
      ),
      render: (user) => (
        <Checkbox
          size="small"
          checked={users.isSelected(user)}
          onChange={() => users.toggleSelected(user)}
        />
      ),
    },
    {
      key: 'user',
      label: t('users.user'),
      render: (user) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <UserAvatar name={user.name || user.userName} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {user.name || user.userName}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {user.email}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      key: 'roles',
      label: t('users.roles'),
      render: (user) => <UserRoleChips roleNames={users.rolesOfUser[user.id]} />,
    },
    {
      key: 'phone',
      label: t('users.phone'),
      render: (user) => user.phoneNumber || t('common.notAvailable'),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (user) => (
        <StatusPill
          label={user.isActive ? t('common.active') : t('common.locked')}
          color={user.isActive ? 'success' : 'error'}
        />
      ),
    },
    {
      key: 'lastLogin',
      label: t('users.lastLogin'),
      render: (user) => (
        <Typography variant="body2" color="text.secondary">
          {formatDate(user.extraProperties?.LastLoginTime, language, t('common.notAvailable'))}
        </Typography>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (user) => (
        <IconButton size="small" onClick={(event) => onOpenMenu(event, user)}>
          <MoreVertIcon fontSize="small" />
        </IconButton>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={users.items}
      loading={users.loading}
      pagination={pagination}
      isRowSelected={users.isSelected}
    />
  );
}
