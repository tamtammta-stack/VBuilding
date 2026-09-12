import { useCallback, useRef, useState } from 'react';

/**
 * Turns a `<ConfirmDialog>` into an awaitable call, so a destructive handler reads the way the
 * old `window.confirm` did without blocking the tab:
 *
 *   const confirm = useConfirm();
 *   if (!(await confirm.ask({ message: t('users.confirmDelete', { name }) }))) return;
 *
 * Render `<ConfirmDialog {...confirm.dialogProps} />` once per screen.
 */
export function useConfirm() {
  const [request, setRequest] = useState(null);
  const resolveRef = useRef(null);

  const ask = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolveRef.current = resolve;
        setRequest(options);
      }),
    [],
  );

  const settle = useCallback((answer) => {
    setRequest(null);
    resolveRef.current?.(answer);
    resolveRef.current = null;
  }, []);

  return {
    ask,
    dialogProps: {
      open: request !== null,
      title: request?.title,
      message: request?.message,
      confirmLabel: request?.confirmLabel,
      destructive: request?.destructive ?? true,
      onConfirm: () => settle(true),
      onCancel: () => settle(false),
    },
  };
}
