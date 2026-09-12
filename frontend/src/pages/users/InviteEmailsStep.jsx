import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { Alert, Button, Chip, Paper, Stack, TextField, Typography } from '@mui/material';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { isValidEmail } from './inviteEmails';

const COMMIT_KEYS = ['Enter', ',', ';'];

/** First step of the invite wizard: the addresses, as chips in a box that behaves like one. */
export default function InviteEmailsStep({ invite }) {
  const { t } = useTranslation();
  const fileInput = useRef(null);
  const emailInput = useRef(null);

  function handleKeyDown(event) {
    if (COMMIT_KEYS.includes(event.key)) {
      event.preventDefault();
      invite.commitRaw();
    } else if (event.key === 'Backspace' && !invite.raw) {
      invite.removeLastEmail();
    }
  }

  function handleFileChosen(event) {
    const file = event.target.files?.[0];
    // Cleared straight away so choosing the same file twice fires `change` again.
    event.target.value = '';
    if (file) invite.importFile(file);
  }

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2">{t('invitations.emailAddresses')}</Typography>

      <Paper
        variant="outlined"
        sx={{ p: 1, minHeight: 120, cursor: 'text' }}
        onClick={() => emailInput.current?.focus()}
      >
        <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.75}>
          {invite.emails.map((email) => (
            <Chip
              key={email}
              label={email}
              size="small"
              color={isValidEmail(email) ? 'default' : 'error'}
              variant={isValidEmail(email) ? 'filled' : 'outlined'}
              onDelete={() => invite.removeEmail(email)}
            />
          ))}
          <TextField
            inputRef={emailInput}
            variant="standard"
            placeholder={invite.emails.length === 0 ? t('invitations.emailPlaceholder') : ''}
            value={invite.raw}
            onChange={(event) => invite.setRaw(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={invite.commitRaw}
            InputProps={{ disableUnderline: true }}
            sx={{ flexGrow: 1, minWidth: 200 }}
          />
        </Stack>
      </Paper>

      <Stack direction="row" alignItems="center" spacing={1}>
        <InfoOutlinedIcon fontSize="small" color="disabled" />
        <Typography variant="caption" color="text.secondary" sx={{ flexGrow: 1 }}>
          {t('invitations.emailSeparatorHint')}
        </Typography>
        <Button
          size="small"
          startIcon={<UploadFileIcon />}
          onClick={() => fileInput.current?.click()}
        >
          {t('invitations.bulkImport')}
        </Button>
        <input ref={fileInput} type="file" accept=".csv,.txt" hidden onChange={handleFileChosen} />
      </Stack>

      {invite.invalid.length > 0 && (
        <Alert severity="warning">
          {t('invitations.invalidAddresses', { list: invite.invalid.join(', ') })}
        </Alert>
      )}
    </Stack>
  );
}
