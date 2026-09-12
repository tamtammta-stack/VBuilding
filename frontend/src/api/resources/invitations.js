import api from '../client';
import { body } from './httpHelpers';

const ENDPOINT = '/api/app/invitation';

export const invitationsApi = {
  list: (params) => api.get(ENDPOINT, { params }).then(body),

  /** `emails` is free text; the server splits it and reports the outcome per address. */
  create: ({ emails, roleNames, buildingId, expiresAt }) =>
    api
      .post(ENDPOINT, {
        emails,
        roleNames,
        buildingId: buildingId || null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      })
      .then(body),

  resend: (id) => api.post(`${ENDPOINT}/${id}/resend`).then(body),
  revoke: (id) => api.post(`${ENDPOINT}/${id}/revoke`).then(body),
  remove: (id) => api.delete(`${ENDPOINT}/${id}`).then(body),

  // --- anonymous: used by the accept-invitation page ------------------------------------
  preview: (token) => api.get(`${ENDPOINT}/by-token`, { params: { token } }).then(body),
  accept: (payload) => api.post(`${ENDPOINT}/accept`, payload).then(body),
};

/** Mirrors the `InvitationStatus` enum, which is serialised as a number. */
export const INVITATION_STATUS = {
  pending: 0,
  accepted: 1,
  revoked: 2,
};

export const INVITATION_STATUS_KEY = {
  [INVITATION_STATUS.pending]: 'pending',
  [INVITATION_STATUS.accepted]: 'accepted',
  [INVITATION_STATUS.revoked]: 'revoked',
};
