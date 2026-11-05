import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apartmentsApi, floorsApi, queryParams } from '../../api';
import { usePagedList } from '../../hooks';
import { apartmentPayloadOf, generationPayloadOf, statusFilterParams } from './apartmentRules';

/**
 * Everything the apartment screen reads and writes: the paged list of one building, the apartment
 * shown in the detail dialog, and the four write actions.
 *
 * `notice` and `confirm` come from the page so the whole screen keeps one banner and one
 * confirmation dialog; only their callbacks are used here, and those are stable across renders.
 */
export function useApartments({ buildingId, filters, notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError, showSuccess } = notice;
  const { ask } = confirm;

  const [detail, setDetail] = useState(null);

  const params = useMemo(
    () =>
      queryParams({
        BuildingId: buildingId,
        FloorId: filters.floorId,
        ...statusFilterParams(filters.status),
      }),
    [buildingId, filters],
  );

  // Without a building the endpoint would page over every tenant's apartments, so it is not called.
  const list = usePagedList(apartmentsApi.list, { params, enabled: Boolean(buildingId) });
  const { error: listError, reload } = list;

  useEffect(() => {
    if (listError) showError(listError);
  }, [listError, showError]);

  const openDetail = useCallback(
    (apartment) => run(async () => setDetail(await apartmentsApi.get(apartment.id))),
    [run],
  );

  const closeDetail = useCallback(() => setDetail(null), []);

  /** `apartment` is null when the dialog was opened to add one. */
  const save = useCallback(
    (apartment, draft) =>
      run(async () => {
        const payload = apartmentPayloadOf(draft);
        if (apartment) await apartmentsApi.update(apartment.id, payload);
        else await apartmentsApi.create(payload);
        await reload();
      }),
    [reload, run],
  );

  const remove = useCallback(
    async (apartment) => {
      const confirmed = await ask({
        message: t('apartments.confirmDelete', { code: apartment.code }),
      });
      if (!confirmed) return;

      await run(async () => {
        await apartmentsApi.remove(apartment.id);
        await reload();
      });
    },
    [ask, reload, run, t],
  );

  /**
   * Written out instead of wrapped in `run` because the success banner quotes the counts the call
   * returns, which `run`'s fixed success message cannot express.
   */
  const generate = useCallback(
    async (draft) => {
      try {
        const result = await floorsApi.generate(generationPayloadOf(buildingId, draft));
        reload();
        showSuccess(
          t('apartments.generateResult', {
            created: result.createdCount,
            skipped: result.skippedCount,
          }),
        );
        return true;
      } catch (error) {
        showError(error);
        return false;
      }
    },
    [buildingId, reload, showError, showSuccess, t],
  );

  return {
    items: list.items,
    loading: list.loading,
    pagination: list.pagination,
    keyword: list.keyword,
    setKeyword: list.setKeyword,
    submitSearch: list.submitSearch,
    reload,
    detail,
    openDetail,
    closeDetail,
    save,
    remove,
    generate,
  };
}
