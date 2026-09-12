import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import { Button, MenuItem, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { CASE_STATUS } from '../../api';
import { CasePriorityValues, enumOptions } from '../../api/enums';
import { plainTransitions } from './caseRules';

/**
 * The moves available on the open case: the transitions the state machine allows from here, plus
 * the standing decisions — who owns it, how urgent it is, whether it goes up or goes emergency.
 *
 * `nextStatuses` comes from the server rather than from a table in the client, so the buttons can
 * never offer a transition the domain would refuse. The three outcomes are filtered out of it:
 * the server answers them on their own endpoints, where the conclusion is written down, and
 * refuses them here.
 */
export default function CaseStatusActions({ subject, nextStatuses, actions }) {
  const { t } = useTranslation();

  const transitions = plainTransitions(nextStatuses);

  return (
    <Stack spacing={1}>
      {/* Acknowledging receipt is what stops the response clock, so it gets its own button
          rather than hiding among the other transitions. */}
      {actions.onReceive && subject.status === CASE_STATUS.new && (
        <Stack direction="row">
          <Button size="small" variant="contained" onClick={() => actions.onReceive(subject)}>
            {t('cases.receive')}
          </Button>
        </Stack>
      )}

      {actions.onChangeStatus && transitions.length > 0 && (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {transitions.map((status) => (
            <Button
              key={status}
              size="small"
              variant="outlined"
              onClick={() => actions.onChangeStatus(subject, status)}
            >
              {t(`enums.caseStatus.${status}`)}
            </Button>
          ))}
        </Stack>
      )}

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
        {actions.onSetPriority && (
          <TextField
            select
            size="small"
            label={t('cases.priority')}
            value={subject.priority}
            onChange={(event) => actions.onSetPriority(subject, Number(event.target.value))}
            sx={{ minWidth: 170 }}
          >
            {enumOptions(t, 'casePriority', CasePriorityValues).map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        )}

        {actions.onAssign && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PersonAddAltIcon />}
            onClick={() => actions.onAssign(subject)}
          >
            {t('cases.assign')}
          </Button>
        )}

        {actions.onEscalate && !subject.isEscalated && (
          <Button
            size="small"
            color="warning"
            variant="outlined"
            startIcon={<ArrowUpwardIcon />}
            onClick={() => actions.onEscalate(subject)}
          >
            {t('cases.escalate')}
          </Button>
        )}

        {actions.onDeclareEmergency && !subject.isEmergency && (
          <Button
            size="small"
            color="error"
            variant="outlined"
            startIcon={<PriorityHighIcon />}
            onClick={() => actions.onDeclareEmergency(subject)}
          >
            {t('cases.declareEmergency')}
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
