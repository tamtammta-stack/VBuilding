/**
 * The case rules the screens apply in more than one place, as plain functions: the board, the
 * detail dialog, the resident tracking dialog and the create form all have to agree on what a
 * case still allows and how long is left on its response commitment.
 *
 * The enum numbers live in `api/resources/cases.js` and the colour maps in `api/enums.js`, next
 * to every other enum in the app; this module reads them rather than repeating them.
 */
import { CASE_STATUS, CASE_TYPE, REPORTER_KIND } from '../../api';
import {
  CasePriorityColor,
  CaseStatusColor,
  CaseTypeValues,
  HandlingDepartmentValues,
  ReporterKindValues,
  enumOptions,
} from '../../api/enums';
import { P } from '../../api/permissions';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 60 * 24;
const MILLISECONDS_PER_MINUTE = 60 * 1000;
const BYTES_PER_MEGABYTE = 1024 * 1024;

/** Closed and rejected are terminal: history, not work. */
const TERMINAL_STATUSES = [CASE_STATUS.closed, CASE_STATUS.rejected];

/**
 * The three statuses the change-status endpoint refuses. Each has an endpoint of its own, and only
 * those endpoints collect the cách xử lý and kết quả cuối cùng the specification makes mandatory,
 * so reaching them through a plain transition would leave a case finished with no conclusion.
 */
const OUTCOME_STATUSES = [CASE_STATUS.resolved, CASE_STATUS.closed, CASE_STATUS.rejected];

export function statusColor(status) {
  return CaseStatusColor[status] ?? 'default';
}

export function priorityColor(priority) {
  return CasePriorityColor[priority] ?? 'default';
}

/** Every write button hides on a terminal case instead of calling an endpoint that would refuse. */
export function isActionable(subject) {
  return Boolean(subject) && !TERMINAL_STATUSES.includes(subject.status);
}

/**
 * The API serialises UTC without an offset, so the string has to be pinned to UTC before it is
 * subtracted from the local clock — otherwise every countdown is off by the timezone.
 */
function minutesUntil(value, now) {
  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/.test(value);
  const due = new Date(hasOffset ? value : `${value}Z`).getTime();
  return Math.round((due - now) / MILLISECONDS_PER_MINUTE);
}

/** A span in the largest unit that still reads naturally: 45 phút, 3 giờ, 2 ngày. */
export function durationLabel(minutes, t) {
  if (minutes >= MINUTES_PER_DAY) {
    return t('cases.durationDays', { value: Math.floor(minutes / MINUTES_PER_DAY) });
  }
  if (minutes >= MINUTES_PER_HOUR) {
    return t('cases.durationHours', { value: Math.floor(minutes / MINUTES_PER_HOUR) });
  }
  return t('cases.durationMinutes', { value: minutes });
}

/**
 * How the response commitment stands: counting down while nobody has answered, and a verdict once
 * somebody has. `t` is passed in rather than imported so this module stays free of i18n state.
 */
export function slaCountdownLabel(subject, t, now = Date.now()) {
  if (!subject?.slaDueAt) return '';
  if (subject.respondedAt) return t(subject.isSlaBreached ? 'cases.slaMissed' : 'cases.slaMet');

  const minutes = minutesUntil(subject.slaDueAt, now);
  return minutes < 0
    ? t('cases.slaOverdue', { duration: durationLabel(-minutes, t) })
    : t('cases.slaRemaining', { duration: durationLabel(minutes, t) });
}

/** The promise a chosen issue group carries, shown to the reporter before they submit. */
export function slaCommitmentLabel(group, t) {
  if (!group) return '';
  return t('cases.slaCommitment', { duration: durationLabel(group.slaMinutes, t) });
}

/**
 * Why an attachment will not be accepted, or `null` when it will.
 *
 * The server is still the authority — this is the same ceiling, read from the plan features the
 * profile already carries, applied before the bytes leave the browser. Uploading thirty megabytes
 * of video over a phone connection is a slow way to be told the plan allows five.
 *
 * `maxMegabytes` of `null` means the plan promises no ceiling, and nothing is checked here.
 */
export function attachmentSizeError(file, maxMegabytes, t) {
  if (!file || maxMegabytes === null || maxMegabytes === undefined) return null;

  return file.size > maxMegabytes * BYTES_PER_MEGABYTE
    ? t('cases.attachmentTooLarge', { max: maxMegabytes })
    : null;
}

export function emptyCaseDraft(buildingId = '', reporterKind = REPORTER_KIND.resident) {
  return {
    buildingId,
    reporterKind,
    caseType: CASE_TYPE.feedback,
    issueGroupId: '',
    floorId: '',
    locationApartmentId: '',
    locationText: '',
    content: '',
  };
}

/**
 * A fresh draft that keeps where the last case was raised. Somebody reporting two problems in the
 * same corridor should not have to pick the building and the spot again.
 */
export function caseDraftOf(subject) {
  const draft = emptyCaseDraft();
  if (!subject) return draft;

  return {
    ...draft,
    buildingId: subject.buildingId ?? '',
    reporterKind: subject.reporterKind ?? draft.reporterKind,
    caseType: subject.caseType ?? CASE_TYPE.feedback,
    floorId: subject.floorId ?? '',
    locationApartmentId: subject.locationApartmentId ?? '',
    locationText: subject.locationText ?? '',
  };
}

/** Empty selects hold `''`; the API wants a real id or nothing at all. */
export function casePayloadOf(draft) {
  return {
    buildingId: draft.buildingId,
    reporterKind: draft.reporterKind,
    issueGroupId: draft.issueGroupId,
    locationText: draft.locationText.trim(),
    content: draft.content.trim(),
    floorId: draft.floorId || null,
    locationApartmentId: draft.locationApartmentId || null,
  };
}

export function caseTypeOptions(t) {
  return enumOptions(t, 'caseType', CaseTypeValues);
}

export function reporterKindOptions(t) {
  return enumOptions(t, 'reporterKind', ReporterKindValues);
}

/**
 * The capacity the form opens on, read from the login: management staff mostly file on behalf of
 * the building, a board member for the board. It is only a default; the picker stays editable
 * because a staff member also records what a visitor at the desk reports.
 */
const REPORTER_KIND_BY_ROLE = [
  ['manager', REPORTER_KIND.management],
  ['staff', REPORTER_KIND.management],
  ['board', REPORTER_KIND.board],
  ['investor', REPORTER_KIND.investor],
  ['partner', REPORTER_KIND.partner],
];

export function defaultReporterKind(hasRole) {
  const match = REPORTER_KIND_BY_ROLE.find(([role]) => hasRole(role));
  return match ? match[1] : REPORTER_KIND.resident;
}

export function departmentOptions(t) {
  return enumOptions(t, 'department', HandlingDepartmentValues);
}

/** The create form offers only the groups that belong to the kind of case being raised. */
export function issueGroupsOfType(groups, caseType) {
  return groups.filter((group) => group.caseType === caseType);
}

/**
 * The picker's sections, in the order a resident scans them: technical first because that is
 * most of what gets reported, then security, cleaning, customer service, and whatever is left.
 * A department with no group of this type gets no section.
 */
const PICKER_DEPARTMENT_ORDER = [1, 0, 2, 3, 9];

export function issueGroupSections(groups, caseType, t) {
  const ofType = issueGroupsOfType(groups, caseType);

  return PICKER_DEPARTMENT_ORDER.map((department) => ({
    department,
    label: t(`enums.department.${department}`),
    groups: ofType.filter((group) => group.defaultDepartment === department),
  })).filter((section) => section.groups.length > 0);
}

/**
 * The subset of `actions` the signed-in user may invoke, keyed the way the dialogs expect. The
 * whole permission matrix of the case screens is here, in one readable block, so no screen can
 * quietly forget a gate: a handler that is `undefined` makes its button disappear.
 */
export function permittedCaseActions(actions, can) {
  const gate = (permission, handler) => (can(permission) ? handler : undefined);

  return {
    onReceive: gate(P.cases.process, actions.receive),
    onChangeStatus: gate(P.cases.process, actions.changeStatus),
    onSetPriority: gate(P.cases.process, actions.setPriority),
    onRecordVerification: gate(P.cases.process, actions.recordVerification),
    onUpload: gate(P.cases.process, actions.upload),
    onAssign: gate(P.cases.assign, actions.assign),
    onSetEta: gate(P.cases.changeEta, actions.setEta),
    onScheduleNextUpdate: gate(P.cases.changeEta, actions.scheduleNextUpdate),
    onAddPublicNote: gate(P.cases.publicNote, actions.addPublicNote),
    onAddInternalNote: gate(P.cases.internalNote, actions.addInternalNote),
    onResolve: gate(P.cases.proposeResolution, actions.resolve),
    onClose: gate(P.cases.close, actions.close),
    onReject: gate(P.cases.close, actions.reject),
    onEscalate: gate(P.cases.escalate, actions.escalate),
    onDeclareEmergency: gate(P.cases.emergency, actions.declareEmergency),

    // Downloading an attachment needs no extra power: the case itself was already authorised.
    onDownload: actions.download,
  };
}

/** The moves the plain status buttons may fire; the three outcomes belong to the outcome form. */
export function plainTransitions(nextStatuses) {
  return nextStatuses.filter((status) => !OUTCOME_STATUSES.includes(status));
}

/**
 * The outcome handlers that survive both gates: the permission that granted them, and the state
 * machine, which the status buttons no longer speak for now that the outcomes have left that row.
 * A handler that is `undefined` takes its button with it, exactly as in `permittedCaseActions`.
 */
export function reachableOutcomeActions(actions, nextStatuses) {
  const reachable = (status, handler) => (nextStatuses.includes(status) ? handler : undefined);

  return {
    onResolve: reachable(CASE_STATUS.resolved, actions.onResolve),
    onClose: reachable(CASE_STATUS.closed, actions.onClose),
    onReject: reachable(CASE_STATUS.rejected, actions.onReject),
  };
}
