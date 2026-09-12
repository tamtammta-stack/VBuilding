import { useCallback, useEffect, useRef, useState } from 'react';
import { reportsApi } from '../../api';

/**
 * The single overview payload every block on the reports screen reads, plus the Excel export that
 * covers the same period.
 *
 * `notice` comes from the page so the whole screen keeps one banner; only its callbacks are used
 * here, and those are stable across renders.
 */
export function useReportOverview({ year, buildingId, notice }) {
  const { clear, showError } = notice;
  const [overview, setOverview] = useState(null);
  const requestSeq = useRef(0);

  const load = useCallback(async () => {
    // Changing a filter supersedes the request in flight; a late answer must not overwrite.
    const seq = (requestSeq.current += 1);
    clear();
    try {
      const result = await reportsApi.overview({ year, buildingId });
      if (seq === requestSeq.current) setOverview(result);
    } catch (error) {
      if (seq === requestSeq.current) showError(error);
    }
  }, [buildingId, clear, showError, year]);

  useEffect(() => {
    load();
  }, [load]);

  /**
   * The workbook is saved by the API layer, which also turns the Blob error body a failed download
   * returns into a normal error, so there is nothing left to do here but show it.
   */
  const exportExcel = useCallback(async () => {
    try {
      await reportsApi.exportExcel({ year, buildingId });
    } catch (error) {
      showError(error);
    }
  }, [buildingId, showError, year]);

  return { overview, exportExcel };
}
