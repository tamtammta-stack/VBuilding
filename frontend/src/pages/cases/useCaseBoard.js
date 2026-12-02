import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ATTACHMENT_KIND, caseAttachmentsApi, casesApi, queryParams } from '../../api';
import { F } from '../../api/features';
import { P } from '../../api/permissions';
import { useAuth } from '../../context/AuthContext';
import { usePagedList } from '../../hooks';
import { attachmentSizeError } from './caseRules';

const EMPTY_COUNTERS = {
  openCount: 0,
  slaBreachedCount: 0,
  emergencyCount: 0,
  resolvedTodayCount: 0,
};

/**
 * Everything the coordination screen reads and writes: the paged board, the counters above it,
 * the case open in the detail dialog, and every command the specification allows on a case.
 *
 * `notice` and `confirm` come from the page so the whole screen keeps one banner and one
 * confirmation dialog; only their callbacks are used here, and those are stable across renders.
 */
export function useCaseBoard({ buildingId, filters, notice, confirm }) {
  const { t } = useTranslation();
  const { run, showError, showWarning } = notice;
  const { ask } = confirm;
  const { can, featureValue } = useAuth();

  // Related history is other people's cases by definition, so the server keeps it for callers
  // who read every case; a handler working an assigned case simply gets none.
  const canReadHistory = can(P.cases.viewAll);

  // Null when the plan promises no ceiling, which is also what a profile without the feature says.
  const maxAttachmentMegabytes = featureValue(F.attachments.maxFileMegabytes);

  const [counters, setCounters] = useState(EMPTY_COUNTERS);
  const [subject, setSubject] = useState(null);
  const [nextStatuses, setNextStatuses] = useState([]);
  const [relatedHistory, setRelatedHistory] = useState([]);

  const counterSeq = useRef(0);

  // Which case the dialog is showing, as a ref rather than state: the write actions have to know
  // it without being re-created — and therefore re-registered — every time the dialog changes.
  const openCaseId = useRef(null);

  const fetchBoard = useCallback(async (params) => {
    // The tiles ride on the same response as the rows, so a late answer must not overwrite the
    // counters of a newer one.
    const seq = (counterSeq.current += 1);
    const result = await casesApi.board(params);
    if (seq === counterSeq.current) setCounters(result);
    return result;
  }, []);

  const params = useMemo(
    () =>
      queryParams({
        BuildingId: buildingId,
        CaseType: filters.caseType,
        Status: filters.status,
        Priority: filters.priority,
        Department: filters.department,
        AssigneeUserId: filters.assigneeUserId,
        OnlyOverdue: filters.onlyOverdue || undefined,
        OnlyMine: filters.onlyMine || undefined,
      }),
    [buildingId, filters],
  );

  const list = usePagedList(fetchBoard, { params, enabled: Boolean(buildingId), pageSize: 12 });
  const { error, reload } = list;

  useEffect(() => {
    if (error) showError(error);
  }, [error, showError]);

  /** The case in the dialog together with the moves the state machine now allows on it. */
  const loadSubject = useCallback(async (id) => {
    const [detail, statuses] = await Promise.all([casesApi.get(id), casesApi.nextStatuses(id)]);
    setSubject(detail);
    setNextStatuses(statuses);
  }, []);

  const openDetail = useCallback(
    (row) =>
      run(async () => {
        openCaseId.current = row.id;
        await loadSubject(row.id);
        if (canReadHistory) setRelatedHistory(await casesApi.relatedHistory(row.id));
      }),
    [canReadHistory, loadSubject, run],
  );

  const closeDetail = useCallback(() => {
    openCaseId.current = null;
    setSubject(null);
    setNextStatuses([]);
    setRelatedHistory([]);
  }, []);

  const perform = useCallback(
    (target, operation) =>
      run(async () => {
        await operation();
        // Acting from a table row must not pop the dialog open, so the case in the dialog is
        // reloaded only when it is the very case that was acted on.
        if (openCaseId.current === target.id) await loadSubject(target.id);
        reload();
      }),
    [loadSubject, reload, run],
  );

  const confirmThen = useCallback(
    async (target, messageKey, operation) => {
      const confirmed = await ask({
        message: t(messageKey, { code: target.code }),
        destructive: false,
      });
      if (confirmed) await perform(target, operation);
    },
    [ask, perform, t],
  );

  const actions = useMemo(
    () => ({
      receive: (target) => perform(target, () => casesApi.receive(target.id)),
      changeStatus: (target, status) =>
        perform(target, () => casesApi.changeStatus(target.id, status)),
      setPriority: (target, priority) =>
        perform(target, () => casesApi.setPriority(target.id, priority)),
      recordVerification: (target, payload) =>
        perform(target, () => casesApi.recordVerification(target.id, payload)),
      assign: (target, payload) => perform(target, () => casesApi.assign(target.id, payload)),
      setEta: (target, payload) => perform(target, () => casesApi.setEta(target.id, payload)),
      scheduleNextUpdate: (target, at) =>
        perform(target, () => casesApi.scheduleNextUpdate(target.id, at)),
      addPublicNote: (target, content) =>
        perform(target, () => casesApi.addNote(target.id, { content, isInternal: false })),
      addInternalNote: (target, content) =>
        perform(target, () => casesApi.addNote(target.id, { content, isInternal: true })),
      resolve: (target, payload) => perform(target, () => casesApi.resolve(target.id, payload)),
      close: (target, finalResult) => perform(target, () => casesApi.close(target.id, finalResult)),
      reject: (target, finalResult) =>
        perform(target, () => casesApi.reject(target.id, finalResult)),

      // Both of these change how the whole building treats the case, so they ask first.
      escalate: (target) =>
        confirmThen(target, 'cases.confirmEscalate', () => casesApi.escalate(target.id)),
      declareEmergency: (target) =>
        confirmThen(target, 'cases.confirmEmergency', () => casesApi.declareEmergency(target.id)),

      upload: (target, file) => {
        const tooLarge = attachmentSizeError(file, maxAttachmentMegabytes, t);
        if (tooLarge) return showWarning(tooLarge);

        return perform(target, () =>
          caseAttachmentsApi.upload(target.id, file, ATTACHMENT_KIND.handling),
        );
      },
      download: (target, attachment) =>
        run(() => caseAttachmentsApi.download(target.id, attachment)),
    }),
    [confirmThen, maxAttachmentMegabytes, perform, run, showWarning, t],
  );

  return {
    items: list.items,
    loading: list.loading,
    pagination: list.pagination,
    keyword: list.keyword,
    setKeyword: list.setKeyword,
    submitSearch: list.submitSearch,
    counters,
    subject,
    nextStatuses,
    relatedHistory,
    openDetail,
    closeDetail,
    actions,
  };
}
