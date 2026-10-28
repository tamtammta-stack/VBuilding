import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usersApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { usePagedList } from '../../hooks';

/** Small on purpose: every row costs one extra request for its role names. */
const PAGE_SIZE = 12;

export const BULK_ACTION = { activate: 'activate', deactivate: 'deactivate', delete: 'delete' };

/** Resolves to `[id, roleNames]`, or `[id, null]` when the lookup failed. */
async function roleNamesEntry(user) {
  try {
    const roles = await usersApi.rolesOf(user.id);
    return [user.id, roles.map((role) => role.name)];
  } catch {
    return [user.id, null];
  }
}

/** Applies one bulk action row by row and returns the accounts it could not apply to. */
async function applyToEach(users, action) {
  const failures = [];

  for (const user of users) {
    try {
      if (action === BULK_ACTION.delete) await usersApi.remove(user.id);
      else await usersApi.patch(user, { isActive: action === BULK_ACTION.activate });
    } catch {
      failures.push(user.userName);
    }
  }

  return failures;
}

/**
 * The accounts tab: the paged list, the role names shown per row, the row selection and every
 * action that changes an account.
 *
 * @param options.notice  the screen's banner, which reports both failures and confirmations
 * @param options.confirm the screen's confirmation dialog
 * @param options.enabled false while another tab is on screen, so the list is not fetched
 */
export function useUserList({ notice, confirm, enabled }) {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();

  const list = usePagedList(usersApi.list, { enabled, pageSize: PAGE_SIZE });
  const { items, reload, error } = list;

  const [rolesOfUser, setRolesOfUser] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    if (error) notice.showError(error);
    // `notice` is rebuilt on every render of the screen, so listing it here would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  // ABP's user list does not carry role names, so they are fetched per row. A failed lookup
  // yields null, which the table renders differently from "this account genuinely has no role".
  useEffect(() => {
    let active = true;

    Promise.all(items.map(roleNamesEntry)).then((entries) => {
      if (active) setRolesOfUser(Object.fromEntries(entries));
    });

    return () => {
      active = false;
    };
  }, [items]);

  // A selection is a list of ids from the rows that were on screen; another page, another search
  // or a reload leaves it pointing at rows the user can no longer see. Returning the previous
  // array when it is already empty keeps React from re-rendering for nothing.
  useEffect(() => {
    setSelectedIds((previous) => (previous.length === 0 ? previous : []));
  }, [items]);

  const isAllSelected = items.length > 0 && selectedIds.length === items.length;

  /** Rejects on failure instead of using the banner: the dialog shows the error itself. */
  async function create(form) {
    notice.clear();
    await usersApi.create(form);
    notice.showSuccess(t('users.created', { name: form.userName }));
    reload();
  }

  /** The dialog opens on the server's answer, so it never shows a stale set of roles. */
  async function roleAssignmentFor(user) {
    try {
      const roles = await usersApi.rolesOf(user.id);
      return { user, roleNames: roles.map((role) => role.name) };
    } catch (lookupError) {
      notice.showError(lookupError);
      return null;
    }
  }

  async function assignRoles(user, roleNames) {
    const done = await notice.run(() => usersApi.setRoles(user.id, roleNames));
    if (done) reload();
    return done;
  }

  /** Rejects on failure, like `create`. */
  async function resetPassword(user, newPassword) {
    notice.clear();
    await usersApi.patch(user, { password: newPassword });
    notice.showSuccess(t('users.passwordReset'));
    // Reload so the row carries the new concurrency stamp; without it a second edit fails.
    reload();
  }

  async function toggleActive(user) {
    if (await notice.run(() => usersApi.patch(user, { isActive: !user.isActive }))) reload();
  }

  async function remove(user) {
    const confirmed = await confirm.ask({
      message: t('users.confirmDelete', { name: user.userName }),
    });
    if (!confirmed) return;
    if (await notice.run(() => usersApi.remove(user.id))) reload();
  }

  /**
   * Applies one change to every selected account except the signed-in one, so an administrator
   * cannot lock or delete themselves out of the system in a single click.
   */
  async function applyToSelection(action) {
    const targets = items.filter(
      (user) => selectedIds.includes(user.id) && user.id !== currentUser?.id,
    );

    if (targets.length === 0) {
      notice.showInfo(t('users.bulkSkippedSelf'));
      return;
    }
    if (action === BULK_ACTION.delete && !(await confirmBulkDelete(targets.length))) return;

    const failures = await applyToEach(targets, action);
    if (failures.length === 0) notice.showSuccess(t('users.bulkDone', { count: targets.length }));
    else notice.showWarning(t('users.bulkPartial', { list: failures.join(', ') }));

    reload();
  }

  function confirmBulkDelete(count) {
    return confirm.ask({ message: t('users.confirmBulkDelete', { count }) });
  }

  return {
    ...list,
    rolesOfUser,
    selectedIds,
    isAllSelected,
    isSelected: (user) => selectedIds.includes(user.id),
    toggleSelected: (user) =>
      setSelectedIds((previous) =>
        previous.includes(user.id)
          ? previous.filter((id) => id !== user.id)
          : [...previous, user.id],
      ),
    toggleAllSelected: () => setSelectedIds(isAllSelected ? [] : items.map((user) => user.id)),
    clearSelection: () => setSelectedIds([]),
    create,
    roleAssignmentFor,
    assignRoles,
    resetPassword,
    toggleActive,
    remove,
    applyToSelection,
  };
}
