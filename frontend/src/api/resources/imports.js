import api from '../client';
import { body, rethrowBlobError, saveBlob } from './httpHelpers';

/** The two sheets the importer understands; also the path segment of every endpoint below. */
export const IMPORT_KIND = {
  apartments: 'apartments',
  residents: 'residents',
};

export const importsApi = {
  async downloadTemplate(kind) {
    try {
      const response = await api.get(`/api/import/${kind}/template`, { responseType: 'blob' });
      saveBlob(response, `${kind}-template.xlsx`);
    } catch (error) {
      await rethrowBlobError(error);
    }
  },

  /** Uploads a filled-in template. Valid rows are saved even when others fail. */
  upload(kind, buildingId, file) {
    const formData = new FormData();
    formData.append('file', file);

    return api
      .post(`/api/import/${kind}`, formData, {
        params: { buildingId },
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(body);
  },
};
