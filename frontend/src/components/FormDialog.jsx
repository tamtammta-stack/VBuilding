import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

/**
 * Modal wrapper for the create/edit forms. Owns nothing but the frame: the caller passes the
 * fields as children and handles `onSubmit`.
 *
 * Submitting is wired to a real `<form>`, so Enter works and the browser applies `required`
 * before `onSubmit` ever runs.
 *
 * `error` is shown inside the dialog rather than on the page banner, which the backdrop covers.
 */
export default function FormDialog({
  open,
  title,
  onClose,
  onSubmit,
  submitLabel,
  submitting = false,
  submitDisabled = false,
  maxWidth = 'sm',
  error = null,
  children,
}) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={maxWidth}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <DialogTitle>{title}</DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            {children}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={submitting || submitDisabled}>
            {submitLabel ?? t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
