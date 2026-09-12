import { useCallback, useEffect, useState } from 'react';

/**
 * A read-only list used to fill a dropdown: apartments of a building, roles, fee types.
 *
 * Unlike `usePagedList` it has no paging and no search, and — importantly — it keeps the load
 * error instead of swallowing it, so a select can explain why it is empty rather than looking
 * merely unpopulated.
 *
 * @param fetcher  () => Promise<Array>
 * @param deps     values the fetcher closes over; the list reloads when they change
 * @param enabled  skip while a prerequisite is missing (no building chosen, no permission)
 */
export function useLookup(fetcher, deps = [], enabled = true) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // The caller controls invalidation through `deps`; adding `fetcher` here would reload on
  // every render for the inline arrow functions these call sites naturally use.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fetcher, deps);

  useEffect(() => {
    let active = true;

    if (!enabled) {
      setOptions([]);
      return undefined;
    }

    setLoading(true);
    setError(null);
    load()
      .then((result) => active && setOptions(result ?? []))
      .catch((loadError) => {
        if (!active) return;
        setOptions([]);
        setError(loadError);
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [load, enabled]);

  return { options, loading, error };
}
