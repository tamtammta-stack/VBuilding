import api from '../client';
import { body, items, rethrowBlobError, saveBlob } from './httpHelpers';

const CASES = '/api/app/case';
const ISSUE_GROUPS = '/api/app/issue-group';
const ATTACHMENTS = '/api/cases';

/**
 * The enum numbers the case screens compare against, mirroring VBuilding.Domain.Cases. They are
 * persisted values, so they are named here rather than written as bare numbers in the rules module.
 */
export const CASE_TYPE = { feedback: 0, incident: 1, request: 2 };

export const CASE_PRIORITY = { normal: 0, important: 1, urgent: 2 };

export const CASE_STATUS = {
  new: 0,
  received: 1,
  verifying: 2,
  inProgress: 3,
  waitingThirdParty: 4,
  needMoreInfo: 5,
  resolved: 6,
  closed: 7,
  rejected: 9,
};

export const ATTACHMENT_KIND = { report: 0, handling: 1 };

/** Every case command is a POST on the case with a verb, and answers with the refreshed case. */
const command = (id, verb, payload) => api.post(`${CASES}/${id}/${verb}`, payload).then(body);

export const casesApi = {
  list: (params) => api.get(CASES, { params }).then(body),

  /** The coordination list: the open cases plus the counters shown above them. */
  board: (params) => api.get(`${CASES}/board`, { params }).then(body),

  get: (id) => api.get(`${CASES}/${id}`).then(body),

  /** The moves the state machine allows from where the case is now, as plain status numbers. */
  nextStatuses: (id) => api.get(`${CASES}/${id}/next-statuses`).then(items),

  relatedHistory: (id) => api.get(`${CASES}/${id}/related-history`).then(items),

  create: (payload) => api.post(CASES, payload).then(body),

  receive: (id) => command(id, 'receive'),
  changeStatus: (id, status) => command(id, 'change-status', { status }),
  setPriority: (id, priority) => command(id, 'set-priority', { priority }),
  recordVerification: (id, payload) => command(id, 'record-verification', payload),
  assign: (id, payload) => command(id, 'assign', payload),
  setEta: (id, payload) => command(id, 'set-eta', payload),
  scheduleNextUpdate: (id, at) => command(id, 'schedule-next-update', { at }),
  addNote: (id, payload) => command(id, 'add-note', payload),
  resolve: (id, payload) => command(id, 'resolve', payload),
  close: (id, finalResult) => command(id, 'close', { finalResult }),
  reject: (id, finalResult) => command(id, 'reject', { finalResult }),
  escalate: (id, reason) => command(id, 'escalate', { reason }),
  declareEmergency: (id, note) => command(id, 'declare-emergency', { note }),
};

export const issueGroupsApi = {
  list: (params) => api.get(ISSUE_GROUPS, { params }).then(body),

  /** Active groups only, carrying the response commitment the create-case form quotes. */
  lookup: () => api.get(`${ISSUE_GROUPS}/lookup`).then(items),

  create: (payload) => api.post(ISSUE_GROUPS, payload).then(body),
  update: (id, payload) => api.put(`${ISSUE_GROUPS}/${id}`, payload).then(body),
  remove: (id) => api.delete(`${ISSUE_GROUPS}/${id}`).then(body),
};

export const caseAttachmentsApi = {
  /**
   * Multipart rather than JSON: the endpoint is a hand-written controller reading an IFormFile
   * named `file`, because ABP's conventional controllers cannot express a file body.
   */
  upload(caseId, file, kind) {
    const form = new FormData();
    form.append('file', file);
    return api.post(`${ATTACHMENTS}/${caseId}/attachments`, form, { params: { kind } }).then(body);
  },

  /** The response is the file itself, so it is saved rather than returned to the caller. */
  async download(caseId, attachment) {
    try {
      const response = await api.get(`${ATTACHMENTS}/${caseId}/attachments/${attachment.id}`, {
        responseType: 'blob',
      });
      saveBlob(response, attachment.fileName);
    } catch (error) {
      await rethrowBlobError(error);
    }
  },
};
