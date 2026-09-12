import { Button, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fromDateTimeInput, toDateTimeInput } from '../../utils/format';

const REASON_ROWS = 2;

/**
 * Thời gian cam kết: the ETA promised to the reporter and the moment the next word is due.
 *
 * The reason is mandatory rather than merely validated by the server, because every ETA change is
 * written into the case history and a change nobody can explain is what the specification is
 * trying to stop. The button stays disabled until it is filled in.
 */
export default function CaseTimingForm({ subject, onSetEta, onScheduleNextUpdate }) {
  const { t } = useTranslation();

  const [eta, setEta] = useState(toDateTimeInput(subject.eta));
  const [reason, setReason] = useState('');
  const [situation, setSituation] = useState('');
  const [nextUpdate, setNextUpdate] = useState(toDateTimeInput(subject.nextUpdateAt));

  function submitEta() {
    onSetEta(subject, {
      eta: fromDateTimeInput(eta),
      reason: reason.trim(),
      currentSituation: situation.trim() || null,
    });
  }

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2">{t('cases.timing')}</Typography>

      {onSetEta && (
        <>
          <TextField
            size="small"
            type="datetime-local"
            label={t('cases.eta')}
            value={eta}
            onChange={(event) => setEta(event.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            required
            multiline
            rows={REASON_ROWS}
            size="small"
            label={t('cases.etaReason')}
            helperText={t('cases.etaReasonRequired')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <TextField
            multiline
            rows={REASON_ROWS}
            size="small"
            label={t('cases.currentSituation')}
            value={situation}
            onChange={(event) => setSituation(event.target.value)}
          />
          <Stack direction="row" justifyContent="flex-end">
            <Button
              size="small"
              variant="outlined"
              disabled={!eta || !reason.trim()}
              onClick={submitEta}
            >
              {t('cases.setEta')}
            </Button>
          </Stack>
        </>
      )}

      {onScheduleNextUpdate && (
        <>
          <TextField
            size="small"
            type="datetime-local"
            label={t('cases.nextUpdate')}
            value={nextUpdate}
            onChange={(event) => setNextUpdate(event.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <Stack direction="row" justifyContent="flex-end">
            <Button
              size="small"
              variant="outlined"
              disabled={!nextUpdate}
              onClick={() => onScheduleNextUpdate(subject, fromDateTimeInput(nextUpdate))}
            >
              {t('cases.scheduleNextUpdate')}
            </Button>
          </Stack>
        </>
      )}
    </Stack>
  );
}
