import { useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { queryParams, vehiclesApi } from '../../api';
import { usePagedList } from '../../hooks';
import { vehiclePayloadOf } from './vehicleRules';

/**
 * Everything the vehicle screen reads and writes: the paged list of one building plus the two
 * write actions behind its dialog and its delete button.
 *
 * `notice` and `confirm` come from the page so the whole screen keeps one banner and one
 * confirmation dialog; only their callbacks are used here, and those are stable across renders.
 */
export function useVehicles({ buildingId, filters, notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError } = notice;
  const { ask } = confirm;

  const params = useMemo(
    () => queryParams({ BuildingId: buildingId, Type: filters.type }),
    [buildingId, filters],
  );

  // Without a building the endpoint would page over every tenant's vehicles, so it is not called.
  const list = usePagedList(vehiclesApi.list, { params, enabled: Boolean(buildingId) });
  const { error: listError, reload } = list;

  useEffect(() => {
    if (listError) showError(listError);
  }, [listError, showError]);

  /** `vehicle` is null when the dialog was opened to register one. */
  const save = useCallback(
    (vehicle, draft) =>
      run(async () => {
        const payload = vehiclePayloadOf(draft);
        if (vehicle) await vehiclesApi.update(vehicle.id, payload);
        else await vehiclesApi.create(payload);
        await reload();
      }),
    [reload, run],
  );

  const remove = useCallback(
    async (vehicle) => {
      const confirmed = await ask({
        message: t('vehicles.confirmDelete', { plate: vehicle.plateNumber }),
      });
      if (!confirmed) return;

      await run(async () => {
        await vehiclesApi.remove(vehicle.id);
        await reload();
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
    save,
    remove,
  };
}
