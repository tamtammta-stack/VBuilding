import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { invoicesApi, queryParams } from '../../api';
import { usePagedList } from '../../hooks';
import { formatCurrency } from '../../utils/format';

/**
 * Everything the invoice tab reads and writes: the paged list, the summary tiles that follow the
 * same filters, the invoice shown in the detail dialog, and the three write actions.
 *
 * `notice` and `confirm` come from the page so the whole screen keeps one banner and one
 * confirmation dialog; only their callbacks are used here, and those are stable across renders.
 */
export function useInvoices({ buildingId, filters, notice, confirm }) {
  const { t, i18n } = useTranslation();
  const { run, showError, showSuccess } = notice;
  const { ask } = confirm;

  const [summary, setSummary] = useState(null);
  const [detail, setDetail] = useState(null);
  const summarySeq = useRef(0);

  const params = useMemo(
    () =>
      queryParams({
        BuildingId: buildingId,
        PeriodYear: filters.year,
        PeriodMonth: filters.month,
        Status: filters.status,
      }),
    [buildingId, filters],
  );

  const list = usePagedList(invoicesApi.list, { params, enabled: Boolean(buildingId) });
  const { error: listError, reload: reloadList, search } = list;

  useEffect(() => {
    if (listError) showError(listError);
  }, [listError, showError]);

  // The tiles count the same invoices the table shows, so they repeat the committed search term.
  const summaryParams = useMemo(() => queryParams({ ...params, Filter: search }), [params, search]);

  const loadSummary = useCallback(async () => {
    if (!buildingId) {
      setSummary(null);
      return;
    }

    // Changing a filter supersedes the request in flight; a late answer must not overwrite.
    const seq = (summarySeq.current += 1);
    try {
      const result = await invoicesApi.summary(summaryParams);
      if (seq === summarySeq.current) setSummary(result);
    } catch (error) {
      if (seq === summarySeq.current) showError(error);
    }
  }, [buildingId, summaryParams, showError]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const reload = useCallback(() => {
    reloadList();
    loadSummary();
  }, [loadSummary, reloadList]);

  const openDetail = useCallback(
    (invoice) => run(async () => setDetail(await invoicesApi.get(invoice.id))),
    [run],
  );

  const closeDetail = useCallback(() => setDetail(null), []);

  /**
   * Written out instead of wrapped in `run` because the success banner quotes the counts the call
   * returns, which `run`'s fixed success message cannot express.
   */
  const generate = useCallback(
    async (draft) => {
      try {
        const result = await invoicesApi.generate({
          buildingId,
          periodYear: Number(draft.year),
          periodMonth: Number(draft.month),
          issueDate: draft.issueDate || null,
          dueDate: draft.dueDate || null,
          feeTypeIds: draft.feeTypeIds,
        });
        reload();
        showSuccess(
          t('fees.generateResult', {
            created: result.createdCount,
            skipped: result.skippedCount,
            amount: formatCurrency(result.totalAmount, i18n.language),
          }),
        );
        return true;
      } catch (error) {
        showError(error);
        return false;
      }
    },
    [buildingId, i18n.language, reload, showError, showSuccess, t],
  );

  const recordPayment = useCallback(
    (invoice, draft) =>
      run(async () => {
        const updated = await invoicesApi.recordPayment(invoice.id, {
          amount: Number(draft.amount),
          paidAt: draft.paidAt || null,
          method: draft.method,
          reference: draft.reference || null,
        });
        // Collecting always lands on the refreshed invoice, including when the form was opened
        // from a table row rather than from the detail dialog.
        setDetail(updated);
        reload();
      }),
    [reload, run],
  );

  const cancel = useCallback(
    async (invoice) => {
      const confirmed = await ask({ message: t('fees.confirmCancel', { code: invoice.code }) });
      if (!confirmed) return;

      await run(async () => {
        await invoicesApi.cancel(invoice.id);
        setDetail(null);
        reload();
      });
    },
    [ask, reload, run, t],
  );

  return {
    items: list.items,
    loading: list.loading,
    pagination: list.pagination,
    keyword: list.keyword,
    setKeyword: list.setKeyword,
    submitSearch: list.submitSearch,
    summary,
    detail,
    openDetail,
    closeDetail,
    generate,
    recordPayment,
    cancel,
  };
}
