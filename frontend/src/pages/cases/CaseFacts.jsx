import { Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '../../utils/format';
import CaseFact from './CaseFact';
import { slaCountdownLabel } from './caseRules';

/**
 * Who reported it, where, what was promised and who owns it.
 *
 * The reporter's name, phone and apartment arrive empty unless the caller may see them, so the
 * three facts fall back to a dash rather than being hidden — the row keeps its shape either way.
 */
function headerFacts(subject, t, at) {
  return [
    { key: 'reporter', label: t('cases.reporter'), value: subject.reporterName },
    {
      key: 'reporterKind',
      label: t('cases.reporterKind'),
      value: t(`enums.reporterKind.${subject.reporterKind ?? 0}`),
    },
    { key: 'phone', label: t('cases.reporterPhone'), value: subject.reporterPhone },
    { key: 'apartment', label: t('cases.reporterApartment'), value: subject.reporterApartmentCode },
    { key: 'location', label: t('cases.location'), value: subject.locationText },
    { key: 'issueGroup', label: t('cases.issueGroup'), value: subject.issueGroupName },
    {
      key: 'department',
      label: t('cases.department'),
      value: subject.department == null ? null : t(`enums.department.${subject.department}`),
    },
    { key: 'reportedAt', label: t('cases.reportedAt'), value: at(subject.reportedAt) },
    { key: 'sla', label: t('cases.sla'), value: slaCountdownLabel(subject, t) },
    {
      key: 'eta',
      label: t('cases.eta'),
      value: subject.eta ? at(subject.eta) : t('cases.etaUnknown'),
    },
    { key: 'nextUpdate', label: t('cases.nextUpdate'), value: at(subject.nextUpdateAt) },
    {
      key: 'assignee',
      label: t('cases.assignee'),
      value: subject.assigneeName ?? t('cases.unassigned'),
    },
  ];
}

/**
 * What the case concluded: what was found, why, what was done and how it ended.
 *
 * These are the only place the four mandatory conclusion fields appear once a case is closed —
 * the forms that write them disappear with the rest of the write half. An empty row is dropped
 * rather than shown as a dash, because on a case that has not concluded yet a column of dashes
 * would read as a conclusion of "nothing".
 */
function conclusionFacts(subject, t, at) {
  // Resolved is stamped when the work was done and Closed when it was confirmed; a case that was
  // rejected has only the latter, so the earlier of the two is what "completed" means here.
  const completedAt = subject.resolvedAt ?? subject.closedAt;

  return [
    {
      key: 'verificationResult',
      label: t('cases.verificationResult'),
      value:
        subject.verificationResult == null
          ? null
          : t(`enums.verificationResult.${subject.verificationResult}`),
    },
    { key: 'cause', label: t('cases.cause'), value: subject.cause },
    { key: 'handlingMethod', label: t('cases.handlingMethod'), value: subject.handlingMethod },
    { key: 'finalResult', label: t('cases.finalResult'), value: subject.finalResult },
    {
      key: 'completedAt',
      label: t('cases.completedAt'),
      value: completedAt ? at(completedAt) : null,
    },
  ].filter((fact) => Boolean(fact.value));
}

/** The header strip of the detail dialog, and below it whatever the case has concluded so far. */
export default function CaseFacts({ subject }) {
  const { t, i18n } = useTranslation();
  const at = (value) => formatDateTime(value, i18n.language);

  const conclusion = conclusionFacts(subject, t, at);

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={3} rowGap={2} flexWrap="wrap" useFlexGap>
        {headerFacts(subject, t, at).map((fact) => (
          <CaseFact
            key={fact.key}
            label={fact.label}
            value={fact.value || t('common.notAvailable')}
          />
        ))}
      </Stack>

      {/* Stacked rather than laid out in the strip above: three of the five are free text and
          need the full width of the dialog to stay readable. */}
      {conclusion.length > 0 && (
        <Stack spacing={1.5}>
          {conclusion.map((fact) => (
            <CaseFact key={fact.key} label={fact.label} value={fact.value} />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
