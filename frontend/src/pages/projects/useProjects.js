import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { projectsApi } from '../../api';
import { useLookup } from '../../hooks';
import { projectPayloadOf } from './projectRules';

/**
 * The project list and the three writes on it. A workspace has a handful of projects, so the
 * endpoint answers with a plain list and this rides on `useLookup`, re-asking by bumping a token
 * the way the plan catalogue does.
 */
export function useProjects({ notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError } = notice;
  const { ask } = confirm;

  const [reloadToken, setReloadToken] = useState(0);
  const list = useLookup(() => projectsApi.list(), [reloadToken]);
  const { error } = list;

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  useEffect(() => {
    if (error) showError(error);
  }, [error, showError]);

  /** `project` is null when the dialog was opened to add one. */
  const save = useCallback(
    (project, draft) =>
      run(async () => {
        const payload = projectPayloadOf(draft);
        if (project) await projectsApi.update(project.id, payload);
        else await projectsApi.create(payload);
        reload();
      }),
    [reload, run],
  );

  const remove = useCallback(
    async (project) => {
      const confirmed = await ask({
        message: t('projects.confirmDelete', { name: project.name }),
      });
      if (!confirmed) return;

      // A project that still holds buildings cannot be removed; the server refuses and says why.
      await run(async () => {
        await projectsApi.remove(project.id);
        reload();
      });
    },
    [ask, reload, run, t],
  );

  return { items: list.options, loading: list.loading, save, remove };
}
