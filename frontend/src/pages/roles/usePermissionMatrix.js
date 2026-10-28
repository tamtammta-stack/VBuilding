import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { permissionGrantsApi, rolesApi } from '../../api';
import { sortRoles } from '../../utils/roles';
import {
  actionColumnsOf,
  applyToEveryRole,
  applyToRole,
  buildFeatures,
  buildMatrix,
  changedRoleNames,
  countGrants,
  countRolesWith,
  filterFeatures,
  grantPayload,
  permissionNamesOf,
} from './permissionMatrix';

/** The permission groups of a settled request, or null when that role could not be read. */
function settledGroups(response) {
  if (response.status !== 'fulfilled') return null;
  return response.value.groups ?? [];
}

/**
 * Loads every role together with its permissions.
 *
 * `allSettled`, not `all`: one role whose permissions fail to load must not blank the whole
 * matrix, because the other roles are still perfectly editable.
 */
async function fetchMatrix() {
  const roles = sortRoles(await rolesApi.all());
  const responses = await Promise.allSettled(
    roles.map((role) => permissionGrantsApi.ofRole(role.name)),
  );

  const loaded = roles.map((role, index) => ({
    role,
    groups: settledGroups(responses[index]),
  }));

  return { ...buildMatrix(loaded), requestedCount: roles.length };
}

/**
 * State for the role permission matrix: what the server holds, what the screen holds, and the
 * difference between the two. All the rules live in `permissionMatrix.js`; this only owns the
 * state, the loading and the saving.
 *
 * @param notice the screen's banner, used for load warnings and for the save outcome
 */
export function usePermissionMatrix(notice) {
  const { t } = useTranslation();

  const [roles, setRoles] = useState([]);
  const [schema, setSchema] = useState([]); // permission groups; the shape is the same per role
  const [saved, setSaved] = useState({}); // roleName -> string[] as stored on the server
  const [edited, setEdited] = useState({}); // roleName -> string[] as edited on screen
  const [collapsed, setCollapsed] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      try {
        const matrix = await fetchMatrix();
        if (!mounted) return;

        const unreadable = matrix.requestedCount - matrix.roles.length;
        if (unreadable > 0) notice.showWarning(t('roles.partialLoad', { count: unreadable }));

        setRoles(matrix.roles);
        setSchema(matrix.schema);
        setSaved(matrix.grantsByRole);
        setEdited(matrix.grantsByRole);
      } catch (error) {
        if (mounted) notice.showError(error);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
    // Runs once: reloading the whole matrix on a language change would drop pending edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const features = useMemo(() => buildFeatures(schema), [schema]);
  const columns = useMemo(() => actionColumnsOf(features), [features]);
  const visibleFeatures = useMemo(() => filterFeatures(features, filter), [features, filter]);
  const roleNames = useMemo(() => roles.map((role) => role.name), [roles]);
  const totalGranted = useMemo(() => countGrants(edited), [edited]);

  const changedRoles = useMemo(
    () => changedRoleNames(roleNames, saved, edited),
    [roleNames, saved, edited],
  );

  const isGranted = useCallback(
    (roleName, permission) => (edited[roleName] ?? []).includes(permission),
    [edited],
  );

  const roleCountWith = useCallback(
    (permission) => countRolesWith(edited, roleNames, permission),
    [edited, roleNames],
  );

  const setForRole = useCallback((roleName, change) => {
    setEdited((previous) => applyToRole(previous, roleName, change));
  }, []);

  const setForEveryRole = useCallback(
    (change) => setEdited((previous) => applyToEveryRole(previous, roleNames, change)),
    [roleNames],
  );

  const toggleCollapsed = useCallback((key) => {
    setCollapsed((previous) =>
      previous.includes(key) ? previous.filter((other) => other !== key) : [...previous, key],
    );
  }, []);

  async function save() {
    setSaving(true);
    const names = permissionNamesOf(features);

    const done = await notice.run(
      () =>
        Promise.all(
          changedRoles.map((roleName) =>
            permissionGrantsApi.setForRole(roleName, grantPayload(names, edited[roleName] ?? [])),
          ),
        ),
      { success: t('roles.saved') },
    );

    if (done) setSaved(edited);
    setSaving(false);
  }

  return {
    roles,
    features,
    columns,
    visibleFeatures,
    filter,
    setFilter,
    totalGranted,
    changedRoles,
    loading,
    saving,
    isGranted,
    roleCountWith,
    setForRole,
    setForEveryRole,
    isCollapsed: (key) => collapsed.includes(key),
    toggleCollapsed,
    discard: () => setEdited(saved),
    save,
  };
}
