import { Button, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const TEXT_ROWS = 2;

/**
 * How the case ends. Proposing completion and confirming it are two different powers, so the two
 * buttons come from two different handlers and either of them can be absent.
 *
 * Rejecting reuses the same final-result text: the specification asks for a written reason there
 * too, and a second box for the same sentence would only invite an empty one.
 */
export default function CaseOutcomeForm({ subject, onResolve, onClose, onReject }) {
  const { t } = useTranslation();
  const [handlingMethod, setHandlingMethod] = useState(subject.handlingMethod ?? '');
  const [finalResult, setFinalResult] = useState(subject.finalResult ?? '');

  const hasResult = Boolean(finalResult.trim());

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2">{t('cases.outcome')}</Typography>

      {onResolve && (
        <TextField
          multiline
          rows={TEXT_ROWS}
          size="small"
          label={t('cases.handlingMethod')}
          value={handlingMethod}
          onChange={(event) => setHandlingMethod(event.target.value)}
        />
      )}

      <TextField
        multiline
        rows={TEXT_ROWS}
        size="small"
        label={t('cases.finalResult')}
        value={finalResult}
        onChange={(event) => setFinalResult(event.target.value)}
      />

      <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        {onResolve && (
          <Button
            size="small"
            variant="contained"
            color="success"
            disabled={!handlingMethod.trim()}
            onClick={() =>
              onResolve(subject, {
                handlingMethod: handlingMethod.trim(),
                finalResult: finalResult.trim() || null,
              })
            }
          >
            {t('cases.resolve')}
          </Button>
        )}

        {onClose && (
          <Button
            size="small"
            variant="contained"
            disabled={!hasResult}
            onClick={() => onClose(subject, finalResult.trim())}
          >
            {t('cases.close')}
          </Button>
        )}

        {onReject && (
          <Button
            size="small"
            variant="outlined"
            color="error"
            disabled={!hasResult}
            onClick={() => onReject(subject, finalResult.trim())}
          >
            {t('cases.reject')}
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
