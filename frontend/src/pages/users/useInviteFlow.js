import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage, invitationsApi } from '../../api';
import { isValidEmail, mergeEmails, parseEmails } from './inviteEmails';

export const INVITE_STEP = { emails: 0, access: 1 };

/**
 * State of the two-step invite wizard: collect the addresses, then decide what the invited
 * people get. The server sends the emails and reports per-address failures, which is why the
 * dialog stays open after a partly successful send.
 */
export function useInviteFlow({ onInvited, onClose }) {
  const { t } = useTranslation();

  const [step, setStep] = useState(INVITE_STEP.emails);
  const [raw, setRaw] = useState('');
  const [emails, setEmails] = useState([]);
  const [role, setRole] = useState('');
  const [buildingId, setBuildingId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const invalid = useMemo(() => emails.filter((email) => !isValidEmail(email)), [emails]);

  function close() {
    setStep(INVITE_STEP.emails);
    setRaw('');
    setEmails([]);
    setRole('');
    setBuildingId('');
    setExpiresAt('');
    setError('');
    setResult(null);
    onClose();
  }

  /** Commits whatever is still in the text box into chips. */
  function commitRaw() {
    if (!raw.trim()) return;
    setEmails((previous) => mergeEmails(previous, parseEmails(raw)));
    setRaw('');
  }

  /** Reads a CSV/TXT file and pulls every address out of it, whatever the column layout is. */
  async function importFile(file) {
    try {
      const found = parseEmails(await file.text()).filter(isValidEmail);
      if (found.length === 0) {
        setError(t('invitations.noEmailInFile'));
        return;
      }
      setEmails((previous) => mergeEmails(previous, found));
      setError('');
    } catch {
      setError(t('invitations.fileReadFailed'));
    }
  }

  function goNext() {
    commitRaw();
    // `emails` still holds the pre-commit list on this render, so the box is merged in by hand.
    const merged = mergeEmails(emails, parseEmails(raw));

    if (merged.length === 0) {
      setError(t('invitations.emailRequired'));
      return;
    }

    setEmails(merged);
    setError('');
    setStep(INVITE_STEP.access);
  }

  async function submit() {
    setBusy(true);
    setError('');
    try {
      const outcome = await invitationsApi.create({
        emails: emails.join(','),
        roleNames: role ? [role] : [],
        buildingId,
        expiresAt,
      });

      setResult(outcome);

      // Only tell the page to refresh when something was actually created.
      if ((outcome.sent ?? []).length > 0) onInvited?.(outcome);

      // Nothing failed: no reason to keep the dialog open.
      if ((outcome.failed ?? []).length === 0) close();
    } catch (sendError) {
      setError(errorMessage(sendError));
    } finally {
      setBusy(false);
    }
  }

  return {
    step,
    raw,
    setRaw,
    emails,
    invalid,
    role,
    setRole,
    buildingId,
    setBuildingId,
    expiresAt,
    setExpiresAt,
    error,
    clearError: () => setError(''),
    result,
    busy,
    commitRaw,
    removeEmail: (email) => setEmails((previous) => previous.filter((other) => other !== email)),
    removeLastEmail: () => setEmails((previous) => previous.slice(0, -1)),
    importFile,
    goNext,
    goBack: () => setStep(INVITE_STEP.emails),
    close,
    submit,
  };
}
