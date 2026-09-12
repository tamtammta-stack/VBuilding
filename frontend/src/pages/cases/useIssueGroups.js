import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { issueGroupsApi } from '../../api';
import { usePagedList } from '../../hooks';

/** The numeric fields arrive from selects and number inputs as strings; the API wants numbers. */
function issueGroupPayloadOf(draft) {
  return {
    code: draft.code.trim(),
    name: draft.name.trim(),
    caseType: Number(draft.caseType),
    defaultDepartment: Number(draft.defaultDepartment),
    slaMinutes: Number(draft.slaMinutes) || 0,
    defaultPriority: Number(draft.defaultPriority),
    isEmergencyByDefault: Boolean(draft.isEmergencyByDefault),
    isActive: Boolean(draft.isActive),
    displayOrder: Number(draft.displayOrder) || 0,
  };
}

/**
 * Nhóm vấn đề and the response commitment on each of them.
 *
 * `notice` and `confirm` come from the page so the screen keeps one banner and one confirmation
 * dialog; only their callbacks are used here, and those are stable across renders.
 */
export function useIssueGroups({ notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError } = notice;
  const { ask } = confirm;

  const list = usePagedList(issueGroupsApi.list);
  const { error, reload } = list;

  useEffect(() => {
    if (error) showError(error);
  }, [error, showError]);

  /** `group` is null when the dialog was opened to add one. */
  const save = useCallback(
    (group, draft) =>
      run(async () => {
        const payload = issueGroupPayloadOf(draft);
        if (group) await issueGroupsApi.update(group.id, payload);
        else await issueGroupsApi.create(payload);
        reload();
      }),
    [reload, run],
  );

  const remove = useCallback(
    async (group) => {
      const confirmed = await ask({
        message: t('issueGroups.confirmDelete', { name: group.name }),
      });
      if (!confirmed) return;

      await run(async () => {
        await issueGroupsApi.remove(group.id);
        reload();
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
