import { useCallback, useState } from 'react';
import { errorMessage } from '../api';

/**
 * The one banner a screen shows above its content. Every page used to keep its own `error` and
 * `notice` state plus a hand-written try/catch per action; this owns both.
 */
export function useNotice() {
  const [notice, setNotice] = useState(null);

  const clear = useCallback(() => setNotice(null), []);
  const showSuccess = useCallback((text) => setNotice({ type: 'success', text }), []);
  const showInfo = useCallback((text) => setNotice({ type: 'info', text }), []);
  const showWarning = useCallback((text) => setNotice({ type: 'warning', text }), []);
  const showError = useCallback((error) => setNotice({ type: 'error', text: errorMessage(error) }), []);

  /**
   * Runs an async action, turning a rejection into an error banner.
   * Resolves to `true` when the action succeeded, so callers can close a dialog only on success:
   *
   *   if (await run(() => usersApi.remove(id), { success: t('users.deleted') })) reload();
   */
  const run = useCallback(
    async (action, { success } = {}) => {
      setNotice(null);
      try {
        await action();
        if (success) setNotice({ type: 'success', text: success });
        return true;
      } catch (error) {
        setNotice({ type: 'error', text: errorMessage(error) });
        return false;
      }
    },
    [],
  );

  return { notice, clear, run, showSuccess, showInfo, showWarning, showError };
}
