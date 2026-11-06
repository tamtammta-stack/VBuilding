using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Cases;

/// <summary>
/// Vụ việc — the record behind every complaint, incident and request in the building.
///
/// The shape follows 5W1H: *what* is the type and issue group, *who* is the reporter and the
/// assignee, *when* is the reported/SLA/ETA timing, *where* is the location text, *why* is the
/// verified cause, and *how* is the handling method. The reporter is only ever asked for the
/// parts the system cannot know by itself.
///
/// Two rules from the specification are enforced here rather than in the application layer,
/// because they must hold no matter who calls: the ETA can only move together with a reason,
/// and history is append-only — nothing in this class removes a timeline entry or an ETA change.
/// </summary>
public class Case : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }

    // --- What ---------------------------------------------------------------------------
    public string Code { get; private set; }
    public CaseType CaseType { get; private set; }
    public Guid IssueGroupId { get; private set; }
    public string Content { get; private set; }

    // --- Who ----------------------------------------------------------------------------

    /// <summary>Account that raised it. Taken from the session, never typed in.</summary>
    public Guid ReporterUserId { get; private set; }

    /// <summary>Resident record behind that account, when the reporter is a resident.</summary>
    public Guid? ReporterResidentId { get; private set; }

    /// <summary>Mã căn hộ of the reporter, resolved from their account at creation time.</summary>
    public Guid? ReporterApartmentId { get; private set; }

    /// <summary>In what capacity the case was raised; chosen on the form, not inferred from the login.</summary>
    public ReporterKind ReporterKind { get; private set; } = ReporterKind.Resident;

    public Guid? AssigneeUserId { get; private set; }
    public DateTime? AssignedAt { get; private set; }
    public HandlingDepartment? Department { get; private set; }

    // --- Where --------------------------------------------------------------------------
    public Guid BuildingId { get; private set; }
    public Guid? FloorId { get; private set; }

    /// <summary>Apartment the problem is in, which need not be the reporter's own.</summary>
    public Guid? LocationApartmentId { get; private set; }

    /// <summary>Free text for places no identifier covers: corridor, basement, lift lobby.</summary>
    public string LocationText { get; private set; }

    // --- When ---------------------------------------------------------------------------
    public DateTime ReportedAt { get; private set; }

    /// <summary>Minutes copied from the issue group, so later config changes cannot rewrite history.</summary>
    public int SlaMinutes { get; private set; }

    /// <summary>Deadline for acknowledging or verifying, derived from the SLA at creation.</summary>
    public DateTime SlaDueAt { get; private set; }

    /// <summary>When management first acknowledged it; this is what stops the SLA clock.</summary>
    public DateTime? RespondedAt { get; private set; }

    /// <summary>Thời gian dự kiến hoàn thành. Null while nobody can honestly estimate it.</summary>
    public DateTime? Eta { get; private set; }

    /// <summary>
    /// When the next progress update is due even if the work is not finished. The product rule is
    /// that a reporter may not know when it ends, but must always know when they will hear next.
    /// </summary>
    public DateTime? NextUpdateAt { get; private set; }

    public DateTime? ResolvedAt { get; private set; }
    public DateTime? ClosedAt { get; private set; }

    // --- Why / How ----------------------------------------------------------------------
    public CasePriority Priority { get; private set; } = CasePriority.Normal;
    public CaseStatus Status { get; private set; } = CaseStatus.New;

    // All four are written only by the methods below, each of which also writes a history row.
    // A public setter would let the application layer change them without that audit entry.
    public CaseVerificationResult? VerificationResult { get; private set; }
    public string? Cause { get; private set; }
    public string? HandlingMethod { get; private set; }
    public string? FinalResult { get; private set; }

    /// <summary>
    /// Emergency Mode. Staff deal with the danger first and update the system afterwards, so the
    /// reason a case went late is recorded instead of being counted as an SLA failure.
    /// </summary>
    public bool IsEmergency { get; private set; }
    public string? EmergencyNote { get; private set; }

    /// <summary>Raised to the board for oversight, per the escalation path.</summary>
    public bool IsEscalated { get; private set; }

    public ICollection<CaseNote> Notes { get; private set; } = new List<CaseNote>();
    public ICollection<CaseAttachment> Attachments { get; private set; } = new List<CaseAttachment>();
    public ICollection<CaseEtaChange> EtaChanges { get; private set; } = new List<CaseEtaChange>();
    public ICollection<CaseTimelineEntry> Timeline { get; private set; } = new List<CaseTimelineEntry>();

    /// <summary>
    /// Late on the response commitment. Once management has answered the clock is frozen at that
    /// moment, so a case answered in time never turns red later.
    /// </summary>
    public bool IsSlaBreached => RespondedAt.HasValue
        ? RespondedAt > SlaDueAt
        : !CaseStateMachine.IsTerminal(Status) && DateTime.UtcNow > SlaDueAt;

    /// <summary>Overdue on the promised finish, which is a different failure from a late response.</summary>
    public bool IsEtaBreached => Eta.HasValue && ResolvedAt is null
        && !CaseStateMachine.IsTerminal(Status) && DateTime.UtcNow > Eta;

    /// <summary>The reporter was promised an update that has not arrived.</summary>
    public bool IsUpdateOverdue => NextUpdateAt.HasValue
        && !CaseStateMachine.IsTerminal(Status) && DateTime.UtcNow > NextUpdateAt;

    private Case()
    {
    }

    public Case(Guid id, Guid? tenantId, string code, CaseType caseType, IssueGroup issueGroup,
        Guid buildingId, Guid reporterUserId, string locationText, string content,
        DateTime? reportedAt = null) : base(id)
    {
        TenantId = tenantId;
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code);
        CaseType = caseType;
        IssueGroupId = issueGroup.Id;
        BuildingId = buildingId;
        ReporterUserId = reporterUserId;

        LocationText = Check.NotNullOrWhiteSpace(
            locationText, nameof(locationText), VBuildingConsts.MaxLengths.Address).Trim();
        Content = Check.NotNullOrWhiteSpace(
            content, nameof(content), VBuildingConsts.Cases.MaxTextLength).Trim();

        // Copied, not referenced: the promise made to this reporter must not change retroactively
        // when someone edits the issue group next month.
        ReportedAt = reportedAt ?? DateTime.UtcNow;
        SlaMinutes = issueGroup.SlaMinutes;
        SlaDueAt = ReportedAt.AddMinutes(issueGroup.SlaMinutes);
        Priority = issueGroup.DefaultPriority;
        Department = issueGroup.DefaultDepartment;
        IsEmergency = issueGroup.IsEmergencyByDefault;
    }

    /// <summary>Links the case to the reporter's own apartment, resolved from their account.</summary>
    public Case SetReporterContext(Guid? residentId, Guid? apartmentId)
    {
        ReporterResidentId = residentId;
        ReporterApartmentId = apartmentId;
        return this;
    }

    public Case SetReporterKind(ReporterKind kind)
    {
        ReporterKind = kind;
        return this;
    }

    /// <summary>
    /// Pins the case to a floor and an apartment. Separate from the free-text location because
    /// the board groups by floor, and a manager may correct the place after verification.
    /// </summary>
    public Case SetLocation(Guid? floorId, Guid? apartmentId)
    {
        FloorId = floorId;
        LocationApartmentId = apartmentId;
        return this;
    }

    // --- state ---------------------------------------------------------------------------

    /// <summary>
    /// Moves the case along the state machine. Refuses transitions the machine does not allow,
    /// so an out-of-order client can never park a case in an impossible state.
    /// </summary>
    public Case ChangeStatus(CaseStatus next, Guid? actorUserId, DateTime? at = null)
    {
        if (next == Status) return this;

        if (!CaseStateMachine.CanTransition(Status, next))
            throw new BusinessException(VBuildingDomainErrorCodes.CaseInvalidTransition)
                .WithData("From", Status.ToString())
                .WithData("To", next.ToString());

        if (next == CaseStatus.InProgress && AssigneeUserId is null)
            throw new BusinessException(VBuildingDomainErrorCodes.CaseNotAssigned);

        var moment = at ?? DateTime.UtcNow;
        var previous = Status;
        Status = next;

        // The first move out of New is the acknowledgement the SLA measures.
        RespondedAt ??= moment;

        if (next == CaseStatus.Resolved) ResolvedAt = moment;
        if (next is CaseStatus.Closed or CaseStatus.Rejected) ClosedAt = moment;

        // Reopening clears the completion stamps so the reports do not count it as finished.
        if (!CaseStateMachine.IsFinished(next))
        {
            ResolvedAt = null;
            ClosedAt = null;
        }

        AddTimeline(CaseEventType.StatusChanged, actorUserId, isPublic: true, at: moment,
            fromStatus: previous, toStatus: next);
        return this;
    }

    public Case AssignTo(Guid userId, HandlingDepartment department, Guid? actorUserId, DateTime? at = null)
    {
        if (CaseStateMachine.IsTerminal(Status))
            throw new BusinessException(VBuildingDomainErrorCodes.CaseAlreadyClosed);

        var moment = at ?? DateTime.UtcNow;

        // Assigning is an acknowledgement in itself, so a case never sits in New with an owner.
        // This goes through ChangeStatus rather than setting the field, so the move is validated
        // by the state machine and — more importantly — leaves its own row in the history. The
        // resident's timeline is built from those rows, and it must show "BQL đã tiếp nhận".
        if (Status == CaseStatus.New) ChangeStatus(CaseStatus.Received, actorUserId, moment);

        AssigneeUserId = userId;
        Department = department;
        AssignedAt = moment;
        RespondedAt ??= moment;

        AddTimeline(CaseEventType.Assigned, actorUserId, isPublic: true, at: moment);
        return this;
    }

    public Case SetPriority(CasePriority priority, Guid? actorUserId)
    {
        if (priority == Priority) return this;

        Priority = priority;
        AddTimeline(CaseEventType.PriorityChanged, actorUserId, isPublic: false,
            detail: priority.ToString());
        return this;
    }

    public Case RecordVerification(CaseVerificationResult result, string? cause, Guid? actorUserId)
    {
        VerificationResult = result;
        if (!cause.IsNullOrWhiteSpace()) Cause = cause!.Trim();

        AddTimeline(CaseEventType.VerificationRecorded, actorUserId, isPublic: true,
            detail: result.ToString());
        return this;
    }

    // --- time commitments -----------------------------------------------------------------

    /// <summary>
    /// Sets or moves the estimated completion time. The reason is mandatory and every revision is
    /// kept, which is the whole point: an ETA that slips silently is indistinguishable from a lie.
    /// </summary>
    public CaseEtaChange SetEta(Guid changeId, DateTime newEta, string reason,
        string? currentSituation, Guid? actorUserId)
    {
        if (CaseStateMachine.IsTerminal(Status))
            throw new BusinessException(VBuildingDomainErrorCodes.CaseAlreadyClosed);

        if (reason.IsNullOrWhiteSpace())
            throw new BusinessException(VBuildingDomainErrorCodes.CaseEtaReasonRequired);

        var change = new CaseEtaChange(changeId, Id, Eta, newEta, reason, currentSituation)
        {
            TenantId = TenantId
        };

        EtaChanges.Add(change);
        Eta = newEta;

        AddTimeline(CaseEventType.EtaChanged, actorUserId, isPublic: true, detail: reason);
        return change;
    }

    public Case ScheduleNextUpdate(DateTime at, Guid? actorUserId)
    {
        NextUpdateAt = at;
        AddTimeline(CaseEventType.NextUpdateScheduled, actorUserId, isPublic: true);
        return this;
    }

    /// <summary>
    /// Switches on emergency handling. Safety comes first, so this only records that normal
    /// update timing does not apply; it never blocks or replaces the real emergency procedure.
    /// </summary>
    public Case DeclareEmergency(string? note, Guid? actorUserId)
    {
        IsEmergency = true;
        Priority = CasePriority.Urgent;
        EmergencyNote = note?.Trim();

        AddTimeline(CaseEventType.EmergencyDeclared, actorUserId, isPublic: true, detail: note);
        return this;
    }

    public Case Escalate(Guid? actorUserId, string? reason = null)
    {
        IsEscalated = true;
        AddTimeline(CaseEventType.EscalatedToBoard, actorUserId, isPublic: false, detail: reason);
        return this;
    }

    // --- outcome ---------------------------------------------------------------------------

    /// <summary>Staff report the work as done; a manager still has to confirm and close it.</summary>
    public Case Resolve(string handlingMethod, string? finalResult, Guid? actorUserId, DateTime? at = null)
    {
        if (handlingMethod.IsNullOrWhiteSpace())
            throw new BusinessException(VBuildingDomainErrorCodes.CaseHandlingMethodRequired);

        HandlingMethod = handlingMethod.Trim();
        if (!finalResult.IsNullOrWhiteSpace()) FinalResult = finalResult!.Trim();

        return ChangeStatus(CaseStatus.Resolved, actorUserId, at);
    }

    /// <summary>Closes the case with the conclusion the reporter will read.</summary>
    public Case Close(string finalResult, Guid? actorUserId, DateTime? at = null)
    {
        if (finalResult.IsNullOrWhiteSpace())
            throw new BusinessException(VBuildingDomainErrorCodes.CaseFinalResultRequired);

        FinalResult = finalResult.Trim();
        return ChangeStatus(CaseStatus.Closed, actorUserId, at);
    }

    public Case Reject(string reason, Guid? actorUserId, DateTime? at = null)
    {
        if (reason.IsNullOrWhiteSpace())
            throw new BusinessException(VBuildingDomainErrorCodes.CaseFinalResultRequired);

        FinalResult = reason.Trim();
        return ChangeStatus(CaseStatus.Rejected, actorUserId, at);
    }

    // --- children ---------------------------------------------------------------------------

    public CaseNote AddNote(Guid noteId, Guid? authorUserId, string content, bool isInternal)
    {
        var note = new CaseNote(noteId, Id, authorUserId, content, isInternal) { TenantId = TenantId };
        Notes.Add(note);

        // An internal note stays out of the resident timeline, but management still sees that
        // something was written and by whom.
        AddTimeline(CaseEventType.NoteAdded, authorUserId, isPublic: !isInternal,
            detail: isInternal ? null : content);
        return note;
    }

    public CaseAttachment AddAttachment(Guid attachmentId, AttachmentKind kind, string fileName,
        string contentType, long size, string blobName, Guid? actorUserId)
    {
        var attachment = new CaseAttachment(attachmentId, Id, kind, fileName, contentType, size, blobName)
        {
            TenantId = TenantId
        };

        Attachments.Add(attachment);
        AddTimeline(CaseEventType.AttachmentAdded, actorUserId, isPublic: true, detail: fileName);
        return attachment;
    }

    /// <summary>
    /// Appends to the history. Private on purpose: every state change writes its own entry, and
    /// there is deliberately no counterpart that removes one.
    /// </summary>
    private void AddTimeline(CaseEventType eventType, Guid? actorUserId, bool isPublic,
        string? detail = null, DateTime? at = null,
        CaseStatus? fromStatus = null, CaseStatus? toStatus = null)
    {
        Timeline.Add(new CaseTimelineEntry(Guid.NewGuid(), Id, eventType, at ?? DateTime.UtcNow,
            actorUserId, isPublic, detail, fromStatus, toStatus)
        {
            TenantId = TenantId
        });
    }

    /// <summary>Records the creation event; called once, right after the aggregate is built.</summary>
    public Case MarkCreated(Guid? actorUserId)
    {
        AddTimeline(CaseEventType.Created, actorUserId, isPublic: true, at: ReportedAt,
            toStatus: CaseStatus.New);
        return this;
    }
}
