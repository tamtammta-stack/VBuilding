/**
 * The dialogs the users screen can put on top of its tables. At most one is open at a time, so
 * the screen keeps a single `{ kind, ...payload }` value rather than one flag per dialog.
 */
export const DIALOG = {
  create: 'create',
  roles: 'roles',
  password: 'password',
  permissions: 'permissions',
  invite: 'invite',
};
