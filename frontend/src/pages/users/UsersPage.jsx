import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import SendIcon from '@mui/icons-material/Send';
import { Button, Card, Divider, Stack, Tab, Tabs } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildingsApi, rolesApi } from '../../api';
import { F } from '../../api/features';
import { P } from '../../api/permissions';
import ConfirmDialog from '../../components/ConfirmDialog';
import NoticeBar from '../../components/NoticeBar';
import PageHeader from '../../components/PageHeader';
import SearchField from '../../components/SearchField';
import { useAuth } from '../../context/AuthContext';
import { useConfirm, useLookup, useNotice } from '../../hooks';
import { sortRoles } from '../../utils/roles';
import { DIALOG } from './dialogKinds';
import InvitationTable from './InvitationTable';
import { useInvitationList } from './useInvitationList';
import UserBulkBar from './UserBulkBar';
import UserDialogs from './UserDialogs';
import UserRowMenu from './UserRowMenu';
import UserTable from './UserTable';
import { useUserList } from './useUserList';

const TAB = { users: 'users', invitations: 'invitations' };

const PAGE_SIZE_OPTIONS = [12, 25, 50];

/** Buildings only fill a dropdown, so a single request covers any realistic tenant. */
const BUILDING_OPTION_LIMIT = 100;

/**
 * User management: the account list on one tab and the outstanding invitations on the other.
 * Accounts come from ABP's Identity module, invitations from the project's own app service.
 */
export default function UsersPage() {
  const { t } = useTranslation();
  const { can, hasFeature } = useAuth();
  const notice = useNotice();
  const confirm = useConfirm();

  const [tab, setTab] = useState(TAB.users);
  const [dialog, setDialog] = useState(null);
  const [menu, setMenu] = useState(null);

  // Inviting by email is an optional module, so the whole invitation half of the screen — the tab
  // as well as the button — belongs to the plans that include it.
  const hasInvitations = hasFeature(F.modules.invitations);
  const canSeeInvitations = can(P.invitations.view) && hasInvitations;

  const users = useUserList({ notice, confirm, enabled: tab === TAB.users });
  const invitations = useInvitationList({
    notice,
    confirm,
    enabled: canSeeInvitations && tab === TAB.invitations,
  });

  const { options: roles } = useLookup(
    async () => sortRoles(await rolesApi.all()),
    [],
    can(P.roles.view),
  );
  const { options: buildings } = useLookup(
    () => buildingsApi.options({ MaxResultCount: BUILDING_OPTION_LIMIT }),
    [],
    can(P.buildings.view),
  );

  // One search box and one page size serve both tabs, which is how the screen behaved when the
  // two lists were still a single lump of state.
  const handleSearchChange = (value) => {
    users.setKeyword(value);
    invitations.setKeyword(value);
  };

  const handleSearchSubmit = () => {
    users.submitSearch();
    invitations.submitSearch();
  };

  const paginationOf = (list) => ({
    ...list.pagination,
    onRowsPerPageChange: (event) => {
      users.pagination.onRowsPerPageChange(event);
      invitations.pagination.onRowsPerPageChange(event);
    },
    rowsPerPageOptions: PAGE_SIZE_OPTIONS,
    labelRowsPerPage: t('users.pageEntries'),
  });

  async function openRoleAssignment(user) {
    const target = await users.roleAssignmentFor(user);
    // A failed lookup already produced a banner; an empty dialog would only add to the confusion.
    if (target) setDialog({ kind: DIALOG.roles, ...target });
  }

  const rowActions = {
    assignRoles: openRoleAssignment,
    // `roleNames` is only the drawer's header caption; it reads the real grants itself.
    editPermissions: (user) =>
      setDialog({
        kind: DIALOG.permissions,
        user: { ...user, roleNames: users.rolesOfUser[user.id] ?? [] },
      }),
    resetPassword: (user) => setDialog({ kind: DIALOG.password, user }),
    toggleActive: users.toggleActive,
    remove: users.remove,
  };

  function handleInvited() {
    // Only switch to a tab that is actually rendered for this user.
    if (!canSeeInvitations) return;
    setTab(TAB.invitations);
    invitations.reload();
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        actions={
          <>
            {can(P.invitations.create) && hasInvitations && (
              <Button
                variant="outlined"
                startIcon={<SendIcon />}
                onClick={() => setDialog({ kind: DIALOG.invite })}
              >
                {t('invitations.invite')}
              </Button>
            )}
            {can(P.users.create) && (
              <Button
                variant="contained"
                startIcon={<PersonAddAlt1Icon />}
                onClick={() => setDialog({ kind: DIALOG.create })}
              >
                {t('users.add')}
              </Button>
            )}
          </>
        }
      />

      <NoticeBar notice={notice.notice} onClose={notice.clear} />

      <Card>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ md: 'center' }}
          spacing={2}
          sx={{ px: 2, pt: 1 }}
        >
          <Tabs
            value={tab}
            onChange={(_, next) => setTab(next)}
            sx={{ flexGrow: 1, minHeight: 44 }}
          >
            <Tab value={TAB.users} label={t('users.tabAccounts')} />
            {canSeeInvitations && <Tab value={TAB.invitations} label={t('users.tabInvitations')} />}
          </Tabs>

          <SearchField
            value={users.keyword}
            onChange={handleSearchChange}
            onSubmit={handleSearchSubmit}
            placeholder={t('users.searchPlaceholder')}
            sx={{ mb: { xs: 1, md: 0 } }}
          />
        </Stack>

        <Divider />

        {tab === TAB.users ? (
          <>
            {users.selectedIds.length > 0 && <UserBulkBar users={users} />}
            <UserTable
              users={users}
              pagination={paginationOf(users)}
              onOpenMenu={(event, user) => setMenu({ anchor: event.currentTarget, user })}
            />
          </>
        ) : (
          <InvitationTable invitations={invitations} pagination={paginationOf(invitations)} />
        )}
      </Card>

      <UserRowMenu menu={menu} onClose={() => setMenu(null)} actions={rowActions} />

      <UserDialogs
        dialog={dialog}
        onClose={() => setDialog(null)}
        users={users}
        lookups={{ roles, buildings }}
        notice={notice}
        onInvited={handleInvited}
      />

      <ConfirmDialog {...confirm.dialogProps} />
    </Stack>
  );
}
