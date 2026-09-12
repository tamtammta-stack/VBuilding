import { useCallback, useEffect, useState } from 'react';
import { casesApi } from '../../api';
import { usePagedList } from '../../hooks';

/**
 * The cases the signed-in resident raised, plus the one open in the tracking dialog.
 *
 * There is no "mine" filter in the query on purpose: without Cases.ViewAll the server already
 * narrows every read to the caller's own cases, so filtering again on the client would only
 * pretend to be the thing that actually protects them.
 *
 * `notice` comes from the page so the screen keeps one banner; only its callbacks are used here.
 */
export function useMyCases({ notice }) {
  const { run, showError } = notice;
  const [subject, setSubject] = useState(null);

  const list = usePagedList(casesApi.list, { pageSize: 12 });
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
  };
}
