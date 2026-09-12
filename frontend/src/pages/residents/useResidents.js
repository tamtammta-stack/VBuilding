import { useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { queryParams, residentsApi } from '../../api';
import { usePagedList } from '../../hooks';
import { residentPayloadOf } from './residentRules';

/**
 * Everything the resident screen reads and writes: the paged list of one building plus the three
 * write actions behind its dialogs.
 *
 * `notice` and `confirm` come from the page so the whole screen keeps one banner and one
 * confirmation dialog; only their callbacks are used here, and those are stable across renders.
 */
export function useResidents({ buildingId, filters, notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError } = notice;
  const { ask } = confirm;

  const params = useMemo(
    () => queryParams({ BuildingId: buildingId, Type: filters.type }),
    [buildingId, filters],
  );

  // Without a building the endpoint would page over every tenant's residents, so it is not called.
  const list = usePagedList(residentsApi.list, { params, enabled: Boolean(buildingId) });
  const { error: listError, reload } = list;

  useEffect(() => {
    if (listError) showError(listError);
  }, [listError, showError]);

  /** `resident` is null when the dialog was opened to add one. */
  const save = useCallback(
    (resident, draft) =>
      run(async () => {
        const payload = residentPayloadOf(draft);
        if (resident) await residentsApi.update(resident.id, payload);
        else await residentsApi.create(payload);
        await reload();
      }),
    [reload, run],
  );

  const remove = useCallback(
    async (resident) => {
      const confirmed = await ask({
        message: t('residents.confirmDelete', { name: resident.fullName }),
      });
      if (!confirmed) return;

      await run(async () => {
        await residentsApi.remove(resident.id);
        await reload();
      });
    },
    [ask, reload, run, t],
  );

  // The list is reloaded because the new account name is shown in its own column.
  const createAccount = useCallback(
    (resident, draft) =>
      run(async () => {
        await residentsApi.createAccount(resident.id, {
          userName: draft.userName,
          password: draft.password,
        });
        await reload();
      }),
    [reload, run],
  );

  return {
    items: list.items,
    loading: list.loading,
    pagination: list.pagination,
    keyword: list.keyword,
    setKeyword: list.setKeyword,
    submitSearch: list.submitSearch,
    reload,
    save,
    remove,
    createAccount,
  };
}
