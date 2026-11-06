import { useEffect, useMemo, useState } from 'react';
import { permissionHistoryApi, queryParams } from '../../api';
import { usePagedList } from '../../hooks';

/**
 * The paged permission history behind the second tab of the roles screen: newest change first,
 * narrowed to roles or users and searched by name. Nothing here writes; the history is append-only
 * on the server and this hook only reads it.
 */
export function usePermissionHistory(notice) {
  const [targetKind, setTargetKind] = useState('');

  const params = useMemo(() => queryParams({ TargetKind: targetKind }), [targetKind]);
  const list = usePagedList(permissionHistoryApi.list, { params });

  useEffect(() => {
    if (list.error) notice.showError(list.error);
  }, [list.error, notice]);

  return {
    items: list.items,
    loading: list.loading,
    pagination: list.pagination,
    keyword: list.keyword,
    setKeyword: list.setKeyword,
    submitSearch: list.submitSearch,
    targetKind,
    setTargetKind,
  };
}
