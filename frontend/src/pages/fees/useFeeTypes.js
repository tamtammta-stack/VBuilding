import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { feeTypesApi } from '../../api';

/**
 * The fee-type catalogue: the list behind the second tab and the picker in the generate dialog,
 * plus its create / update / delete actions.
 *
 * `enabled` is the caller's permission check — without `FeeTypes.View` the list is never fetched,
 * which is what keeps the screen usable for a collector who may only see invoices.
 */
export function useFeeTypes({ enabled, notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError } = notice;
  const { ask } = confirm;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const requestSeq = useRef(0);

  const reload = useCallback(async () => {
    if (!enabled) {
      setItems([]);
      return;
    }

    // Saving twice in quick succession would otherwise let the older answer win.
    const seq = (requestSeq.current += 1);
    setLoading(true);
    try {
      const result = await feeTypesApi.list();
      if (seq === requestSeq.current) setItems(result);
    } catch (error) {
      if (seq === requestSeq.current) showError(error);
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [enabled, showError]);

  useEffect(() => {
    reload();
  }, [reload]);

  /** `feeType` is null when the dialog was opened to add one. */
  const save = useCallback(
    (feeType, draft) =>
      run(async () => {
        const payload = { ...draft, unitPrice: Number(draft.unitPrice) || 0 };
        if (feeType) await feeTypesApi.update(feeType.id, payload);
        else await feeTypesApi.create(payload);
        await reload();
      }),
    [reload, run],
  );

  const remove = useCallback(
    async (feeType) => {
      const confirmed = await ask({
        message: t('fees.confirmDeleteFee', { name: feeType.name }),
      });
      if (!confirmed) return;

      await run(async () => {
        await feeTypesApi.remove(feeType.id);
        await reload();
      });
    },
    [ask, reload, run, t],
  );

  return { items, loading, save, remove };
}
