import { useCallback, useEffect, useMemo, useState } from 'react';
import { errorMessage, GRANT_PROVIDER, isGrantedBy, permissionGrantsApi } from '../../api';

/** The permissions the user was granted directly, which are the only ones the drawer may edit. */
function ownGrantsOf(groups) {
  return groups
    .flatMap((group) => group.permissions)
    .filter((permission) => isGrantedBy(permission, GRANT_PROVIDER.user))
    .map((permission) => permission.name);
}

/**
 * State of the per-user permission drawer.
 *
 * ABP resolves a user's permissions from both their roles and their own grants, and a read
 * reports the two together. Only the direct grants are editable, so the ones a role provides are
 * tracked separately and never written back.
 */
export function useUserPermissions({ user, open }) {
  const [groups, setGroups] = useState([]);
  const [checked, setChecked] = useState([]); // direct grants as edited on screen
  const [initial, setInitial] = useState([]); // direct grants as stored on the server
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [copyFrom, setCopyFrom] = useState('');

  const load = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError('');
    setCopyFrom('');
    try {
      const loaded = (await permissionGrantsApi.ofUser(user.id)).groups ?? [];
      const own = ownGrantsOf(loaded);

      setGroups(loaded);
      setChecked(own);
      setInitial(own);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const allPermissions = useMemo(() => groups.flatMap((group) => group.permissions), [groups]);

  const roleGranted = useMemo(
    () =>
      new Set(
        allPermissions
          .filter((permission) => isGrantedBy(permission, GRANT_PROVIDER.role))
          .map((permission) => permission.name),
      ),
    [allPermissions],
  );

  const isLocked = useCallback((name) => roleGranted.has(name), [roleGranted]);

  /** Enabled = what the user can actually do: own grants plus everything their roles give. */
  const isEnabled = useCallback(
    (name) => checked.includes(name) || roleGranted.has(name),
    [checked, roleGranted],
  );

  const effectiveCount = useMemo(
    () => allPermissions.filter((permission) => isEnabled(permission.name)).length,
    [allPermissions, isEnabled],
  );

  const isDirty = useMemo(() => {
    const before = new Set(initial);
    const after = new Set(checked);
    return before.size !== after.size || [...after].some((name) => !before.has(name));
  }, [initial, checked]);

  async function copyFromUser(sourceId) {
    setCopyFrom(sourceId);
    if (!sourceId) return;

    setLoading(true);
    try {
      const source = (await permissionGrantsApi.ofUser(sourceId)).groups ?? [];
      setChecked(ownGrantsOf(source));
    } catch (copyError) {
      setError(errorMessage(copyError));
    } finally {
      setLoading(false);
    }
  }

  /** Resolves to true when the drawer may close. */
  async function save() {
    setSaving(true);
    setError('');
    try {
      await permissionGrantsApi.setForUser(
        user.id,
        allPermissions.map((permission) => ({
          name: permission.name,
          isGranted: checked.includes(permission.name),
        })),
      );
      setInitial(checked);
      return true;
    } catch (saveError) {
      setError(errorMessage(saveError));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    groups,
    allPermissions,
    loading,
    saving,
    error,
    clearError: () => setError(''),
    copyFrom,
    copyFromUser,
    effectiveCount,
    isDirty,
    isLocked,
    isEnabled,
    toggle: (name) =>
      setChecked((previous) =>
        previous.includes(name) ? previous.filter((other) => other !== name) : [...previous, name],
      ),
    grantAll: () => setChecked(allPermissions.map((permission) => permission.name)),
    clearAll: () => setChecked([]),
    save,
  };
}
