using Microsoft.AspNetCore.Authorization;
using VBuilding.Cases.Dtos;
using VBuilding.Permissions;
using Volo.Abp.Authorization;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;
using Volo.Abp.Users;

namespace VBuilding.Cases;

/// <summary>
/// Turns cases into what the caller is allowed to see.
///
/// Two of the rules of the specification are enforced here and nowhere else, so there is a single
/// place to audit them: management-only notes and non-public history never reach a caller without
/// the internal-note permission, and the reporter's identity is removed unless the caller may see
/// it or is the reporter themselves.
/// </summary>
public class CaseDtoMapper : ITransientDependency
{
    private readonly IRepository<CaseNote, Guid> _noteRepository;
    private readonly IRepository<CaseAttachment, Guid> _attachmentRepository;
    private readonly IRepository<CaseEtaChange, Guid> _etaChangeRepository;
    private readonly IRepository<CaseTimelineEntry, Guid> _timelineRepository;
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly IAuthorizationService _authorizationService;
    private readonly ICurrentUser _currentUser;
    private readonly IssueGroupNameLocalizer _issueGroupNames;

    /// <summary>Resolved once per request; the two permission checks behind it never change mid-call.</summary>
    private ReporterAccess? _reporterAccess;

    public CaseDtoMapper(
        IRepository<CaseNote, Guid> noteRepository,
        IRepository<CaseAttachment, Guid> attachmentRepository,
        IRepository<CaseEtaChange, Guid> etaChangeRepository,
        IRepository<CaseTimelineEntry, Guid> timelineRepository,
        IRepository<IdentityUser, Guid> userRepository,
        IAuthorizationService authorizationService,
        ICurrentUser currentUser,
        IssueGroupNameLocalizer issueGroupNames)
    {
        _noteRepository = noteRepository;
        _attachmentRepository = attachmentRepository;
        _etaChangeRepository = etaChangeRepository;
        _timelineRepository = timelineRepository;
        _userRepository = userRepository;
        _authorizationService = authorizationService;
        _currentUser = currentUser;
        _issueGroupNames = issueGroupNames;
    }

    /// <summary>
    /// Fills the three computed flags, translates the issue group and removes the reporter's
    /// identity where it is not allowed.
    /// Always call this on rows that came out of <see cref="CaseQueryBuilder"/>, because the
    /// projection deliberately leaves both jobs undone.
    /// </summary>
    public async Task<List<CaseListDto>> PrepareAsync(List<CaseListDto> rows)
    {
        ApplyComputedFlags(rows);

        foreach (var row in rows)
        {
            row.IssueGroupName = _issueGroupNames.Localize(row.IssueGroupCode, row.IssueGroupName);
        }

        var access = await ReporterAccessAsync();

        foreach (var row in rows.Where(row => !CanSeeReporterOf(row, access)))
        {
            row.ReporterName = null;
            row.ReporterPhone = null;
            row.ReporterApartmentCode = null;

            // The raw account id identifies the reporter just as well as their name once it is
            // matched against another response, so it goes too.
            row.ReporterUserId = Guid.Empty;
        }

        return rows;
    }

    /// <summary>
    /// How far the caller may see reporter identities.
    ///
    /// The permission matrix distinguishes three levels: the coordinator sees every reporter,
    /// a staff member sees them "theo vụ việc" — only on the cases they are actually working on —
    /// and everyone else sees only their own. `Cases.Assign` is what marks the coordinator,
    /// because assigning work is exactly the row of the matrix that separates the two.
    /// </summary>
    private async Task<ReporterAccess> ReporterAccessAsync()
    {
        if (_reporterAccess is not null) return _reporterAccess.Value;

        var canSee = await _authorizationService.IsGrantedAsync(VBuildingPermissions.Cases.ViewReporter);
        var isCoordinator = await _authorizationService.IsGrantedAsync(VBuildingPermissions.Cases.Assign);

        _reporterAccess = new ReporterAccess(canSee, isCoordinator, _currentUser.Id);
        return _reporterAccess.Value;
    }

    private static bool CanSeeReporterOf(CaseListDto row, ReporterAccess access)
    {
        if (row.ReporterUserId == access.CallerId) return true;
        if (!access.Granted) return false;

        return access.IsCoordinator || row.AssigneeUserId == access.CallerId;
    }

    private readonly record struct ReporterAccess(bool Granted, bool IsCoordinator, Guid? CallerId);

    /// <summary>
    /// Loads the four child collections and strips the ones the caller may not read.
    ///
    /// <paramref name="reporterUserId"/> comes from the entity rather than the DTO on purpose:
    /// <see cref="PrepareAsync"/> has already blanked it on the DTO when the caller is not allowed
    /// to know it, and this method still needs the real value to hide the matching author names.
    /// </summary>
    public async Task<CaseDetailDto> FillChildrenAsync(CaseDetailDto detail, Guid reporterUserId)
    {
        var canSeeInternal = await _authorizationService.IsGrantedAsync(
            VBuildingPermissions.Cases.InternalNote);

        var notes = await _noteRepository.GetListAsync(n => n.CaseId == detail.Id);
        var timeline = await _timelineRepository.GetListAsync(t => t.CaseId == detail.Id);

        // Loaded before the names are resolved rather than with the other children below, because
        // the author of an ETA revision has to be in the same dictionary — and therefore under the
        // same stripping rule — as the authors of the notes and the history.
        var etaChanges = await _etaChangeRepository.GetListAsync(e => e.CaseId == detail.Id);

        if (!canSeeInternal)
        {
            notes = notes.Where(n => !n.IsInternal).ToList();
            timeline = timeline.Where(t => t.IsPublic).ToList();
        }

        var names = await ResolveUserNamesAsync(notes, timeline, etaChanges);

        // The reporter appears in the history as the author of the creation event and of their
        // own replies. Stripping their name from the header but leaving it there would defeat
        // the whole restriction, so the same rule is applied to the child rows.
        var access = await ReporterAccessAsync();
        var visible = reporterUserId == access.CallerId ||
                      (access.Granted && (access.IsCoordinator || detail.AssigneeUserId == access.CallerId));

        if (!visible) names.Remove(reporterUserId);

        detail.Notes = notes.OrderBy(n => n.CreationTime).Select(n => ToDto(n, names)).ToList();
        detail.Timeline = timeline.OrderBy(t => t.At).Select(t => ToDto(t, names)).ToList();
        detail.Attachments = (await _attachmentRepository.GetListAsync(a => a.CaseId == detail.Id))
            .OrderBy(a => a.CreationTime).Select(a => ToDto(a)).ToList();
        detail.EtaChanges = etaChanges.OrderBy(e => e.CreationTime)
            .Select(e => ToDto(e, names)).ToList();

        return detail;
    }

    public static CaseAttachmentDto ToDto(CaseAttachment attachment) =>
        new()
        {
            Id = attachment.Id,
            Kind = attachment.Kind,
            FileName = attachment.FileName,
            ContentType = attachment.ContentType,
            Size = attachment.Size,
            CreationTime = attachment.CreationTime
        };

    // ---------------- helpers ----------------

    /// <summary>
    /// Repeats the three computed properties of the aggregate. They cannot be projected in SQL,
    /// and the DTO is built by a projection rather than from the entity, so the rules are applied
    /// once here on the materialised rows.
    /// </summary>
    private static void ApplyComputedFlags(List<CaseListDto> rows)
    {
        var now = DateTime.UtcNow;

        foreach (var row in rows)
        {
            var isTerminal = CaseStateMachine.IsTerminal(row.Status);

            row.IsSlaBreached = row.RespondedAt.HasValue
                ? row.RespondedAt > row.SlaDueAt
                : !isTerminal && now > row.SlaDueAt;

            row.IsEtaBreached = row.Eta.HasValue && row.ResolvedAt is null
                && !isTerminal && now > row.Eta;

            row.IsUpdateOverdue = row.NextUpdateAt.HasValue && !isTerminal && now > row.NextUpdateAt;
        }
    }

    private async Task<Dictionary<Guid, string>> ResolveUserNamesAsync(
        List<CaseNote> notes, List<CaseTimelineEntry> timeline, List<CaseEtaChange> etaChanges)
    {
        var userIds = notes.Where(n => n.AuthorUserId.HasValue).Select(n => n.AuthorUserId!.Value)
            .Concat(timeline.Where(t => t.ActorUserId.HasValue).Select(t => t.ActorUserId!.Value))
            .Concat(etaChanges.Where(e => e.CreatorId.HasValue).Select(e => e.CreatorId!.Value))
            .Distinct()
            .ToList();

        if (userIds.Count == 0) return new Dictionary<Guid, string>();

        var users = await _userRepository.GetListAsync(u => userIds.Contains(u.Id));
        return users.ToDictionary(u => u.Id, u => u.Name ?? u.UserName);
    }

    private static CaseNoteDto ToDto(CaseNote note, Dictionary<Guid, string> names) =>
        new()
        {
            Id = note.Id,
            AuthorUserId = note.AuthorUserId,
            AuthorName = LookupName(note.AuthorUserId, names),
            IsInternal = note.IsInternal,
            Content = note.Content,
            CreationTime = note.CreationTime
        };

    private static CaseTimelineEntryDto ToDto(CaseTimelineEntry entry, Dictionary<Guid, string> names) =>
        new()
        {
            Id = entry.Id,
            EventType = entry.EventType,
            At = entry.At,
            ActorUserId = entry.ActorUserId,
            ActorName = LookupName(entry.ActorUserId, names),
            FromStatus = entry.FromStatus,
            ToStatus = entry.ToStatus,
            Detail = entry.Detail,
            IsPublic = entry.IsPublic
        };

    private static CaseEtaChangeDto ToDto(CaseEtaChange change, Dictionary<Guid, string> names) =>
        new()
        {
            Id = change.Id,
            PreviousEta = change.PreviousEta,
            NewEta = change.NewEta,
            Reason = change.Reason,
            CurrentSituation = change.CurrentSituation,
            CreatorId = change.CreatorId,
            AuthorName = LookupName(change.CreatorId, names),
            CreationTime = change.CreationTime
        };

    private static string? LookupName(Guid? userId, Dictionary<Guid, string> names) =>
        userId.HasValue && names.TryGetValue(userId.Value, out var name) ? name : null;
}
