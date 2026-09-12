import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AcceptInviteForm from './AcceptInviteForm';
import { useAcceptInvite } from './useAcceptInvite';

const VIEW = { loading: 'loading', done: 'done', form: 'form', failed: 'failed' };

/** Which of the four mutually exclusive states the card is in. */
function viewOf({ loading, done, invitation }) {
  if (loading) return VIEW.loading;
  if (done) return VIEW.done;
  return invitation ? VIEW.form : VIEW.failed;
}

/**
 * Public landing page for an invitation link. The token identifies both the invitee and the
 * workspace, so the visitor only has to pick a user name and a password.
 */
export default function AcceptInvitePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const accept = useAcceptInvite(params.get('token') ?? '');
  const view = viewOf(accept);

  const goToLogin = () => navigate('/login', { replace: true });

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Card sx={{ width: 460 }} elevation={3}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
            <MarkEmailReadOutlinedIcon color="primary" />
            <Typography variant="h5" fontWeight={700}>
              {t('invitations.acceptTitle')}
            </Typography>
          </Stack>

          {view === VIEW.loading && (
            <Stack alignItems="center" sx={{ py: 5 }}>
              <CircularProgress size={28} />
            </Stack>
          )}

          {view === VIEW.done && (
            <Stack spacing={2} sx={{ mt: 2 }}>
              <Alert severity="success">{t('invitations.accepted')}</Alert>
              <Button variant="contained" onClick={goToLogin}>
                {t('auth.signIn')}
              </Button>
            </Stack>
          )}

          {view === VIEW.failed && (
            <Stack spacing={2} sx={{ mt: 2 }}>
              <Alert severity="error">{accept.error}</Alert>
              <Button variant="outlined" onClick={goToLogin}>
                {t('invitations.backToLogin')}
              </Button>
            </Stack>
          )}

          {view === VIEW.form && <AcceptInviteForm accept={accept} />}
        </CardContent>
      </Card>
    </Box>
  );
}
