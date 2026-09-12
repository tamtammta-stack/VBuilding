import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { plansApi } from '../../api';
import { useLookup } from '../../hooks';
import { assignPayloadOf } from './planRules';

/**
 * Which plan every tenant is on, and the one write that changes it.
 *
 * Both lists are short and neither is paged, so they ride on `useLookup` and are re-asked by
 * bumping a token. `notice` comes from the tenant screen so it keeps a single banner.
 */
export function useTenantPlans({ notice, enabled }) {
  const { t } = useTranslation();
  const { run, showError } = notice;

  const [reloadToken, setReloadToken] = useState(0);
  const subscriptions = useLookup(() => plansApi.subscriptions(), [reloadToken], enabled);
  const catalogue = useLookup(() => plansApi.list(), [reloadToken], enabled);

  const error = subscriptions.error ?? catalogue.error;

  useEffect(() => {
    if (error) showError(error);
  }, [error, showError]);

  const byTenant = useMemo(
    () => new Map(subscriptions.options.map((current) => [current.tenantId, current])),
    [subscriptions.options],
  );

  const subscriptionOf = useCallback((tenantId) => byTenant.get(tenantId) ?? null, [byTenant]);

  const assign = useCallback(
    (tenantId, draft) =>
      run(
        async () => {
          await plansApi.assign(assignPayloadOf(tenantId, draft));
          setReloadToken((token) => token + 1);
        },
        { success: t('plans.assigned') },
      ),
    [run, t],
  );

  return {
    plans: catalogue.options,
    loading: subscriptions.loading || catalogue.loading,
    subscriptionOf,
    assign,
  };
}
