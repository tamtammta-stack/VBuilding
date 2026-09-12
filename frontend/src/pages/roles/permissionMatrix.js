/**
 * The rules behind the role permission matrix, with no React and no network access in sight.
 *
 * Everything here takes plain data and returns plain data, which is what makes the part that is
 * easy to get wrong — the tree behaviour ABP expects, where a child permission implies its parent
 * and a parent takes its children with it — readable and testable on its own.
 */

/** Action columns are laid out in this order; anything unknown is appended alphabetically. */
const COLUMN_ORDER = [
  'View',
  'Create',
  'Edit',
  'Update',
  'Delete',
  'ManagePermissions',
  'ManageAccount',
  'Generate',
  'Collect',
  'Assign',
  'Process',
  'Invite',
  'Resend',
  'Revoke',
  'Export',
  'Manage',
  'Import',
];

/** The column holding a feature's top-level permission. Every other action implies it. */
export const VIEW_COLUMN = 'View';

/** The names ABP reports as granted for one provider, flattened out of its group envelope. */
export function grantedNamesOf(groups) {
  return groups
    .flatMap((group) => group.permissions)
    .filter((permission) => permission.isGranted)
    .map((permission) => permission.name);
}

/** `VBuilding.Invoices.Collect` under `VBuilding.Invoices` becomes the `Collect` column. */
function actionSuffixOf(childName, parentName) {
  const prefix = `${parentName}.`;
  return childName.startsWith(prefix) ? childName.slice(prefix.length) : childName;
}

function actionsOf(group, parent) {
  const actions = { [VIEW_COLUMN]: parent.name };

  group.permissions
    .filter((permission) => permission.parentName === parent.name)
    .forEach((child) => {
      actions[actionSuffixOf(child.name, parent.name)] = child.name;
    });

  return actions;
}

/**
 * Turns ABP's flat permission list into features: a top-level permission plus its children,
 * with each child reduced to the action suffix that becomes a column.
 */
export function buildFeatures(groups) {
  return groups.flatMap((group) =>
    group.permissions
      .filter((permission) => !permission.parentName)
      .map((parent) => ({
        key: parent.name,
        groupName: group.displayName,
        displayName: parent.displayName,
        actions: actionsOf(group, parent),
      })),
  );
}

/** Every action any feature declares, ordered so that related columns stay next to each other. */
export function actionColumnsOf(features) {
  const found = new Set(features.flatMap((feature) => Object.keys(feature.actions)));
  const known = COLUMN_ORDER.filter((name) => found.has(name));
  const extra = [...found].filter((name) => !COLUMN_ORDER.includes(name)).sort();
  return [...known, ...extra];
}

export function filterFeatures(features, keyword) {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return features;

  return features.filter((feature) =>
    [feature.displayName, feature.groupName, feature.key].some((text) =>
      text?.toLowerCase().includes(needle),
    ),
  );
}

export function permissionNamesOf(features) {
  return features.flatMap((feature) => Object.values(feature.actions));
}

/**
 * Folds the per-role responses into matrix state. A role whose permissions could not be read is
 * dropped rather than shown empty: an empty row reads as "this role may do nothing", which is a
 * lie, and saving the matrix would then make it true.
 *
 * @param loaded `[{ role, groups }]`, where `groups` is null for a role that failed to load
 */
export function buildMatrix(loaded) {
  const readable = loaded.filter((entry) => entry.groups !== null);

  return {
    roles: readable.map((entry) => entry.role),
    // Every role answers with the same shape, so the first non-empty one describes the columns.
    schema: readable.find((entry) => entry.groups.length > 0)?.groups ?? [],
    grantsByRole: Object.fromEntries(
      readable.map((entry) => [entry.role.name, grantedNamesOf(entry.groups)]),
    ),
  };
}

/**
 * One checkbox click, described as `{ feature, action, isGranted }`.
 *
 * Switching an action on switches its feature on as well, and switching the feature off takes
 * every action with it, which mirrors how ABP evaluates the permission tree on the server.
 */
export function applyToRole(grantsByRole, roleName, change) {
  const permission = change.feature.actions[change.action];
  if (!permission) return grantsByRole;

  const granted = new Set(grantsByRole[roleName] ?? []);
  if (change.isGranted) {
    granted.add(permission);
    granted.add(change.feature.actions[VIEW_COLUMN]);
  } else {
    granted.delete(permission);
    if (change.action === VIEW_COLUMN) {
      Object.values(change.feature.actions).forEach((name) => granted.delete(name));
    }
  }

  return { ...grantsByRole, [roleName]: [...granted] };
}

/** The checkbox in a feature's header row applies one action to every role at once. */
export function applyToEveryRole(grantsByRole, roleNames, change) {
  return roleNames.reduce((next, roleName) => applyToRole(next, roleName, change), grantsByRole);
}

/** Roles whose on-screen set differs from the one the server last confirmed. */
export function changedRoleNames(roleNames, saved, edited) {
  return roleNames.filter((name) => {
    const before = new Set(saved[name] ?? []);
    const after = new Set(edited[name] ?? []);
    return before.size !== after.size || [...after].some((permission) => !before.has(permission));
  });
}

/** How many roles hold `permission`, which is what drives the tri-state header checkbox. */
export function countRolesWith(grantsByRole, roleNames, permission) {
  return roleNames.filter((name) => (grantsByRole[name] ?? []).includes(permission)).length;
}

export function countGrants(grantsByRole) {
  return Object.values(grantsByRole).reduce((total, granted) => total + granted.length, 0);
}

/** ABP replaces a provider's whole set on save, so unchanged permissions are sent back too. */
export function grantPayload(permissionNames, granted) {
  const grantedNames = new Set(granted);
  return permissionNames.map((name) => ({ name, isGranted: grantedNames.has(name) }));
}
