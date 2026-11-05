/**
 * Built-in roles from the widest powers to the narrowest, so the most powerful choice is always
 * read first. Roles a workspace creates itself have no rank and follow in alphabetical order.
 */
const ROLE_RANK = ['admin', 'manager', 'board', 'staff', 'investor', 'partner', 'resident'];

const rankOf = (name) => {
  const rank = ROLE_RANK.indexOf(name);
  return rank === -1 ? ROLE_RANK.length : rank;
};

const byRank = (left, right) => rankOf(left) - rankOf(right) || left.localeCompare(right);

/** Sorts role objects (`{ name }`) as the pickers and the permission matrix show them. */
export const sortRoles = (roles) => [...roles].sort((left, right) => byRank(left.name, right.name));

/** Sorts bare role names, as accounts and invitations carry them. */
export const sortRoleNames = (names) => [...names].sort(byRank);

/** The job title shown for a role; a custom role is shown under the name it was given. */
export const roleLabel = (t, name) => t(`roleNames.${name}`, { defaultValue: name });
