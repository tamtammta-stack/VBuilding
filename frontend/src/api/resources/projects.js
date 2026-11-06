import api from '../client';
import { body, items } from './httpHelpers';

const PROJECTS = '/api/app/project';

/**
 * The projects a workspace manages: the level above the building. A deployment has a handful,
 * so the list is a `ListResultDto` and `list`/`options` hand back plain arrays.
 */
export const projectsApi = {
  list: () => api.get(PROJECTS).then(items),
  options: () => api.get(PROJECTS).then(items),
  get: (id) => api.get(`${PROJECTS}/${id}`).then(body),
  create: (payload) => api.post(PROJECTS, payload).then(body),
  update: (id, payload) => api.put(`${PROJECTS}/${id}`, payload).then(body),
  remove: (id) => api.delete(`${PROJECTS}/${id}`).then(body),
};
