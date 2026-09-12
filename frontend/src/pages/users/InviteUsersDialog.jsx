import CloseIcon from '@mui/icons-material/Close';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import InviteAccessStep from './InviteAccessStep';
import InviteEmailsStep from './InviteEmailsStep';
import { INVITE_STEP, useInviteFlow } from './useInviteFlow';

/**
 * Two-step invite flow: collect the addresses, then decide what the invited people get.
 * The server sends the emails and reports per-address failures, which are shown inline.
 */
export default function InviteUsersDialog({ open, onClose, onInvited, roles, buildings }) {
  const { t } = useTranslation();
  const invite = useInviteFlow({ onInvited, onClose });

  const onEmailsStep = invite.step === INVITE_STEP.emails;
  const failures = invite.result?.failed ?? [];

  return (
    <Dialog open={open} onClose={invite.close} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="flex-start">
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6">{t('invitations.title')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {onEmailsStep ? t('invitations.step1Hint') : t('invitations.step2Hint')}
            </Typography>
          </Box>
          <IconButton size="small" onClick={invite.close}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent>
        <Stepper activeStep={invite.step} sx={{ mb: 3, mt: 1 }}>
          <Step>
            <StepLabel>{t('invitations.stepEmails')}</StepLabel>
          </Step>
          <Step>
            <StepLabel>{t('invitations.stepAccess')}</StepLabel>
          </Step>
        </Stepper>

        {invite.error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={invite.clearError}>
            {invite.error}
          </Alert>
        )}

        {failures.length > 0 && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            <Typography variant="body2" fontWeight={600}>
              {t('invitations.partialResult', {
                sent: invite.result.sent.length,
                failed: failures.length,
              })}
            </Typography>
            {failures.map((failure) => (
              <Typography key={failure.email} variant="caption" display="block">
                {failure.email} — {failure.reason}
              </Typography>
            ))}
          </Alert>
        )}

        {onEmailsStep ? (
          <InviteEmailsStep invite={invite} />
        ) : (
          <InviteAccessStep invite={invite} roles={roles} buildings={buildings} />
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button fullWidth variant="outlined" onClick={onEmailsStep ? invite.close : invite.goBack}>
          {onEmailsStep ? t('common.cancel') : t('common.back')}
        </Button>
        <Button
          fullWidth
          variant="contained"
          disabled={invite.busy}
          onClick={onEmailsStep ? invite.goNext : invite.submit}
        >
          {onEmailsStep ? t('common.next') : t('invitations.send')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
