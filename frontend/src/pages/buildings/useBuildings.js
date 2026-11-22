import { useCallback, useEffect, useState } from 'react';
import { buildingsApi, projectsApi } from '../../api';
import { useLookup } from '../../hooks';
import { buildingPayloadOf } from './buildingRules';

/**
 * The building list, the projects a building can be moved to, and the one write on it. Projects
 * are only fetched when the caller may edit, since nothing else on the screen needs them.
 */
export function useBuildings({ notice, canEdit }) {
  const { run, showError } = notice;

  const [reloadToken, setReloadToken] = useState(0);
  const list = useLookup(() => buildingsApi.options(), [reloadToken]);
  const projects = useLookup(() => projectsApi.list(), [], canEdit);
  const listError = list.error;
  const projectsError = projects.error;

  useEffect(() => {
    if (listError) showError(listError);
  }, [listError, showError]);

  useEffect(() => {
    if (projectsError) showError(projectsError);
  }, [projectsError, showError]);

  const save = useCallback(
    (building, draft) =>
      run(async () => {
        await buildingsApi.update(building.id, buildingPayloadOf(draft));
        setReloadToken((token) => token + 1);
      }),
    [run],
  );

  return { items: list.options, loading: list.loading, projects: projects.options, save };
}
