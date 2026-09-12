import { useEffect, useState } from 'react';
import { plansApi } from '../../api';
import { useAuth } from '../../context/AuthContext';

/**
 * What the signed-in tenant has used of its own plan.
 *
 * The host is skipped rather than asked: it subscribes to nothing, so the request could only come
 * back empty. Nothing is reported to the user when the call fails either — the card is a summary
 * of the screen, not its purpose.
 */
export function usePlanUsage() {
  const { user } = useAuth();
  const [usage, setUsage] = useState(null);

  const tenantId = user?.tenantId ?? null;

  useEffect(() => {
    let active = true;

    if (!tenantId) {
      setUsage(null);
      return undefined;
    }

    plansApi
      .myUsage()
      .then((result) => active && setUsage(result))
      .catch(() => active && setUsage(null));

    return () => {
      active = false;
    };
  }, [tenantId]);

  return usage;
}
