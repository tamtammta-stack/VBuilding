import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { paging } from '../api';

const EMPTY_PAGE = { items: [], totalCount: 0 };

/**
 * Paged, searchable server data for a list screen.
 *
 * Solves three things every list used to solve on its own: it pages, it keeps the search box and
 * the committed search term apart (so typing does not fire a request per keystroke), and it drops
 * responses that arrive after a newer request — the bug where paging quickly leaves an old page on
 * screen.
 *
 * @param fetcher   (params) => Promise<{ items, totalCount }>
 * @param options.params    extra query parameters; changing them resets to page 0
 * @param options.enabled   skip fetching entirely, e.g. while no building is selected
 * @param options.pageSize  initial rows per page
 */
export function usePagedList(fetcher, { params = {}, enabled = true, pageSize = 25 } = {}) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(pageSize);
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(EMPTY_PAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestSeq = useRef(0);

  // Serialised so a caller can pass an object literal without re-triggering on every render.
  const paramsKey = JSON.stringify(params);
  const stableParams = useMemo(() => JSON.parse(paramsKey), [paramsKey]);

  const reload = useCallback(async () => {
    if (!enabled) {
      setData(EMPTY_PAGE);
      return;
    }

    const seq = (requestSeq.current += 1);
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher({
        ...stableParams,
        Filter: search || undefined,
        ...paging(page, rowsPerPage),
      });
      if (seq !== requestSeq.current) return;
      setData(result ?? EMPTY_PAGE);
    } catch (fetchError) {
      if (seq === requestSeq.current) setError(fetchError);
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [fetcher, stableParams, search, page, rowsPerPage, enabled]);

  useEffect(() => {
    reload();
  }, [reload]);

  // A filter change while on page 5 would otherwise ask for a page that no longer exists.
  useEffect(() => {
    setPage(0);
  }, [paramsKey, search]);

  const submitSearch = useCallback(() => setSearch(keyword.trim()), [keyword]);

  const pagination = useMemo(
    () => ({
      page,
      rowsPerPage,
      count: data.totalCount,
      onPageChange: (_, next) => setPage(next),
      onRowsPerPageChange: (event) => {
        setRowsPerPage(Number(event.target.value));
        setPage(0);
      },
    }),
    [page, rowsPerPage, data.totalCount],
  );

  return {
    items: data.items ?? [],
    totalCount: data.totalCount ?? 0,
    loading,
    error,
    reload,
    pagination,
    keyword,
    setKeyword,
    submitSearch,
    search,
  };
}
