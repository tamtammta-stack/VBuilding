import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CaseVerificationResultValues, enumOptions } from '../../api/enums';

const CAUSE_ROWS = 2;

/**
 * Kết quả xác minh — what the person who went to look found, and the cause they identified.
 * The form starts from whatever was recorded before, so re-verifying edits rather than retypes.
 */
export default function CaseVerificationForm({ subject, onSubmit }) {
  const { t } = useTranslation();
  const [result, setResult] = useState(subject.verificationResult ?? '');
  const [cause, setCause] = useState(subject.cause ?? '');

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2">{t('cases.verification')}</Typography>

      <TextField
        select
        size="small"
        label={t('cases.verificationResult')}
        value={result}
        onChange={(event) => setResult(Number(event.target.value))}
      >
        {enumOptions(t, 'verificationResult', CaseVerificationResultValues).map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        multiline
        rows={CAUSE_ROWS}
        size="small"
        label={t('cases.cause')}
        value={cause}
        onChange={(event) => setCause(event.target.value)}
      />

      <Stack direction="row" justifyContent="flex-end">
        <Button
          size="small"
          variant="outlined"
          disabled={result === ''}
          onClick={() => onSubmit(subject, { result, cause: cause.trim() || null })}
        >
          {t('cases.recordVerification')}
        </Button>
      </Stack>
    </Stack>
  );
}
