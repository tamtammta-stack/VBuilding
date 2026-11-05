import api from '../client';
import { body } from './httpHelpers';

const ENDPOINT = '/api/app/permission-change-log';

/** Mirrors `PermissionTargetKind` and `PermissionChangeKind` in VBuilding.Domain. */
export const PERMISSION_TARGET = { role: 0, user: 1 };
export const PERMISSION_CHANGE = { permission: 0, roleMembership: 1 };

/** The permission history is read-only: lines are written by the server as changes are made. */
export const permissionHistoryApi = {
  list: (params) => api.get(ENDPOINT, { params }).then(body),
};
