import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { invitationsApi } from '../../api';
import { usePagedList } from '../../hooks';

/** Kept equal to the accounts tab so both tables page the same way. */
const PAGE_SIZE = 12;

/**
 * The invitations tab: the paged list plus the two things that can still be done to an
 * invitation that nobody has accepted yet.
 *
 * @param options.notice  the screen's banner
 * @param options.confirm the screen's confirmation dialog
 * @param options.enabled false while another tab is on screen, so the list is not fetched
 */
export function useInvitationList({ notice, confirm, enabled }) {
  const { t } = useTranslation();

  const list = usePagedList(invitationsApi.list, { enabled, pageSize: PAGE_SIZE });
  const { reload, error } = list;

  useEffect(() => {
    if (error) notice.showError(error);
    // `notice` is rebuilt on every render of the screen, so listing it here would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  async function resend(invitation) {
    const done = await notice.run(() => invitationsApi.resend(invitation.id), {
      success: t('invitations.resent', { email: invitation.email }),
    });
    if (done) reload();
  }

  async function revoke(invitation) {
    const confirmed = await confirm.ask({
      message: t('invitations.confirmRevoke', { email: invitation.email }),
    });
    if (!confirmed) return;
    if (await notice.run(() => invitationsApi.revoke(invitation.id))) reload();
  }

  return { ...list, resend, revoke };
}
