import { useCallback, useEffect, useState } from 'react';
import { caseAttachmentsApi, casesApi } from '../../api';
import { usePagedList } from '../../hooks';

/**
 * The cases the signed-in resident raised, plus the one open in the tracking dialog.
 *
 * `ReportedByMe` is not what protects a resident: without Cases.ViewAll the server narrows every
 * read to the caller's own cases whatever is asked. It is there for staff, who may read every
 * case and would otherwise find the whole building listed under "my cases".
 *
 * `notice` comes from the page so the screen keeps one banner; only its callbacks are used here.
 */
const OWN_CASES = { ReportedByMe: true };

export function useMyCases({ notice }) {
  const { run, showError } = notice;
  const [subject, setSubject] = useState(null);

  const list = usePagedList(casesApi.list, { params: OWN_CASES, pageSize: 12 });
  const { error, reload } = list;

  useEffect(() => {
    if (error) showError(error);
  }, [error, showError]);

  const openDetail = useCallback(
    (row) => run(async () => setSubject(await casesApi.get(row.id))),
    [run],
  );

  const closeDetail = useCallback(() => setSubject(null), []);

  /** `content` is expected to be trimmed and non-empty; the note box checks that. */
  const addPublicNote = useCallback(
    (content) =>
      run(async () => {
        setSubject(await casesApi.addNote(subject.id, { content, isInternal: false }));
        reload();
      }),
    [reload, run, subject],
  );

  const download = useCallback(
    (target, attachment) => run(() => caseAttachmentsApi.download(target.id, attachment)),
    [run],
  );

  return {
    items: list.items,
    loading: list.loading,
    pagination: list.pagination,
    keyword: list.keyword,
    setKeyword: list.setKeyword,
    submitSearch: list.submitSearch,
    subject,
    openDetail,
    closeDetail,
    addPublicNote,
    download,
  };
}
