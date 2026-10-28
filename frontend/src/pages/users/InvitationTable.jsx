import BlockIcon from '@mui/icons-material/Block';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { INVITATION_STATUS_KEY } from '../../api';
import { P } from '../../api/permissions';
import DataTable from '../../components/DataTable';
import StatusPill from '../../components/StatusPill';
import UserAvatar from '../../components/UserAvatar';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';
import { roleLabel, sortRoleNames } from '../../utils/roles';

const STATUS_COLOR = {
  pending: 'info',
  accepted: 'success',
  revoked: 'default',
  expired: 'warning',
};

/**
 * An invitation that ran out of time is still stored as pending, so expiry is a display state
 * rather than a status: `isPending` is what decides whether it can still be re-sent or revoked.
 */
function statusOf(invitation) {
  const stored = INVITATION_STATUS_KEY[invitation.status] ?? 'pending';
  return {
    isPending: stored === 'pending',
    display: stored === 'pending' && invitation.isExpired ? 'expired' : stored,
  };
}

/** The invitations tab. `invitations` is the whole `useInvitationList` result. */
export default function InvitationTable({ invitations, pagination }) {
  const { t, i18n } = useTranslation();
  const { can } = useAuth();
  const language = i18n.resolvedLanguage || 'vi';

  const sentAt = (invitation) => {
    const sent = formatDate(invitation.lastSentAt, language, t('common.notAvailable'));
    return invitation.sendCount > 1 ? `${sent} (×${invitation.sendCount})` : sent;
  };

  const columns = [
    {
      key: 'email',
      label: t('users.email'),
      render: (invitation) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <UserAvatar name={invitation.email} size={32} />
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {invitation.email}
            </Typography>
            {invitation.invitedBy && (
              <Typography variant="caption" color="text.secondary">
                {t('invitations.invitedBy', { name: invitation.invitedBy })}
              </Typography>
            )}
          </Box>
        </Stack>
      ),
    },
    {
      key: 'roles',
      label: t('users.roles'),
      render: (invitation) => (
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
          {sortRoleNames(invitation.roleNames).map((role) => (
            <Chip key={role} label={roleLabel(t, role)} size="small" variant="outlined" />
          ))}
        </Stack>
      ),
    },
    {
      key: 'building',
      label: t('invitations.building'),
      render: (invitation) => invitation.buildingName || t('common.none'),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (invitation) => {
        const { display } = statusOf(invitation);
        return (
          <StatusPill label={t(`invitations.status.${display}`)} color={STATUS_COLOR[display]} />
        );
      },
    },
    {
      key: 'sentAt',
      label: t('invitations.sentAt'),
      render: (invitation) => (
        <Typography variant="body2" color="text.secondary">
          {sentAt(invitation)}
        </Typography>
      ),
    },
    {
      key: 'expiresAt',
      label: t('invitations.expiresAt'),
      render: (invitation) => (
        <Typography variant="body2" color="text.secondary">
          {formatDate(invitation.expiresAt, language, t('common.notAvailable'))}
        </Typography>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (invitation) => {
        const { isPending } = statusOf(invitation);
        return (
          <>
            {isPending && can(P.invitations.resend) && (
              <Tooltip title={t('invitations.resend')}>
                <IconButton size="small" onClick={() => invitations.resend(invitation)}>
                  <RestartAltIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {isPending && can(P.invitations.revoke) && (
              <Tooltip title={t('invitations.revoke')}>
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => invitations.revoke(invitation)}
                >
                  <BlockIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={invitations.items}
      loading={invitations.loading}
      pagination={pagination}
      emptyMessage={t('invitations.empty')}
    />
  );
}
