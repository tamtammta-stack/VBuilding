import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage, invitationsApi } from '../../api';

const EMPTY_FORM = { userName: '', name: '', phoneNumber: '', password: '', confirm: '' };

/**
 * Everything the public invitation page does: read the invitation behind the token, collect the
 * visitor's details and create the account.
 *
 * The errors are kept as plain text rather than routed through `useNotice`, because this screen
 * has no chrome around it and shows them inside its own card.
 */
export function useAcceptInvite(token) {
  const { t } = useTranslation();

  const [invitation, setInvitation] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      setError(t('invitations.missingToken'));
      setLoading(false);
      return;
    }

    invitationsApi
      .preview(token)
      .then((preview) => {
        setInvitation(preview);
        // The local part of the address is the most likely user name, so offer it pre-filled.
        setForm((previous) => ({ ...previous, userName: preview.email.split('@')[0] }));
      })
      .catch((previewError) => setError(errorMessage(previewError)))
      .finally(() => setLoading(false));
    // `t` is deliberately not a dependency: switching language must not re-fetch the invitation
    // and wipe the user name the visitor has already typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function submit() {
    if (form.password !== form.confirm) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await invitationsApi.accept({
        token,
        userName: form.userName.trim(),
        name: form.name.trim() || null,
        phoneNumber: form.phoneNumber.trim() || null,
        password: form.password,
      });
      setDone(true);
    } catch (acceptError) {
      setError(errorMessage(acceptError));
    } finally {
      setSubmitting(false);
    }
  }

  return {
    invitation,
    form,
    setField: (key) => (event) =>
      setForm((previous) => ({ ...previous, [key]: event.target.value })),
    loading,
    submitting,
    error,
    clearError: () => setError(''),
    done,
    submit,
  };
}
