import { Divider, Stack } from '@mui/material';
import CaseAttachments from './CaseAttachments';
import CaseNotesSection from './CaseNotesSection';
import CaseOutcomeForm from './CaseOutcomeForm';
import { reachableOutcomeActions } from './caseRules';
import CaseTimingForm from './CaseTimingForm';
import CaseVerificationForm from './CaseVerificationForm';

/**
 * Mockup 17.3 — everything a staff member writes back onto a case, in the order the work happens:
 * what was found, when it will be done, how it ended, what was said, what proves it.
 *
 * Each block appears only when its handler was granted, so the same form serves a technician who
 * may only verify and a coordinator who may also close. The outcome block is narrowed further by
 * `nextStatuses`, because ending the case is the one command the status buttons no longer offer.
 */
export default function CaseUpdateForm({ subject, nextStatuses, actions }) {
  const outcome = reachableOutcomeActions(actions, nextStatuses);

  const showTiming = Boolean(actions.onSetEta || actions.onScheduleNextUpdate);
  const showOutcome = Boolean(outcome.onResolve || outcome.onClose || outcome.onReject);
  const showNotes = Boolean(actions.onAddPublicNote || actions.onAddInternalNote);

  return (
    <Stack spacing={2} divider={<Divider flexItem />}>
      {actions.onRecordVerification && (
        <CaseVerificationForm subject={subject} onSubmit={actions.onRecordVerification} />
      )}

      {showTiming && (
        <CaseTimingForm
          subject={subject}
          onSetEta={actions.onSetEta}
          onScheduleNextUpdate={actions.onScheduleNextUpdate}
        />
      )}

      {showOutcome && <CaseOutcomeForm subject={subject} {...outcome} />}

      {showNotes && (
        <CaseNotesSection
          subject={subject}
          onAddPublicNote={actions.onAddPublicNote}
          onAddInternalNote={actions.onAddInternalNote}
        />
      )}

      <CaseAttachments
        subject={subject}
        onUpload={actions.onUpload}
        onDownload={actions.onDownload}
      />
    </Stack>
  );
}
