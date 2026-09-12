import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { plansApi } from '../../api';
import { useLookup } from '../../hooks';
import { planPayloadOf } from './planRules';

/**
 * The plan catalogue and the three writes on it.
 *
 * The endpoint answers with a list rather than a page — a deployment has a handful of plans — so
 * this rides on `useLookup` and re-asks by bumping a token, the way the tenant screen does.
 *
 * `notice` and `confirm` come from the page so the screen keeps one banner and one confirmation
 * dialog; only their callbacks are used here, and those are stable across renders.
 */
export function usePlans({ notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError } = notice;
  const { ask } = confirm;

  const [reloadToken, setReloadToken] = useState(0);
  const list = useLookup(() => plansApi.list(), [reloadToken]);
  const { error } = list;

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  useEffect(() => {
    if (error) showError(error);
  }, [error, showError]);

  /** `plan` is null when the dialog was opened to add one. */
  const save = useCallback(
    (plan, draft) =>
      run(async () => {
        const payload = planPayloadOf(draft);
        if (plan) await plansApi.update(plan.id, payload);
        else await plansApi.create(payload);
        reload();
      }),
    [reload, run],
  );

  const remove = useCallback(
    async (plan) => {
      const confirmed = await ask({ message: t('plans.confirmDelete', { name: plan.name }) });
      if (!confirmed) return;

      // A plan a tenant still sits on cannot be removed; the server refuses and says why.
      await run(async () => {
        await plansApi.remove(plan.id);
        reload();
      });
    },
    [ask, reload, run, t],
  );

  return {
    items: list.options,
    loading: list.loading,
    reload,
    save,
    remove,
  };
}
