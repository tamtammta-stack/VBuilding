import api from '../client';
import { body, rethrowBlobError, saveBlob } from './httpHelpers';

export const reportsApi = {
  overview: ({ year, buildingId }) =>
    api
      .get('/api/app/report/overview', { params: { year, buildingId: buildingId || undefined } })
      .then(body),

  /** Downloads the three-sheet workbook and hands it to the browser. */
  async exportExcel({ year, buildingId }) {
    try {
      const response = await api.get('/api/reports/export', {
        params: { year, buildingId: buildingId || undefined },
        responseType: 'blob',
      });
      saveBlob(response, `vbuilding-report-${year}.xlsx`);
    } catch (error) {
      await rethrowBlobError(error);
    }
  },
};
