using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings;
using VBuilding.Cases.Dtos;
using VBuilding.Permissions;
using VBuilding.Residents;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;
using Volo.Abp.Users;

namespace VBuilding.Cases;

/// <summary>
/// Builds the query every read endpoint of the case module shares: the column filters, the
/// "only my own cases" restriction and the projection that joins all display names in one round
/// trip instead of one query per row.
/// </summary>
public class CaseQueryBuilder : ITransientDependency
{
    private readonly IRepository<Case, Guid> _caseRepository;
    private readonly IRepository<CaseAttachment, Guid> _attachmentRepository;
    private readonly IRepository<IssueGroup, Guid> _issueGroupRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly IAuthorizationService _authorizationService;
    private readonly ICurrentUser _currentUser;

    public CaseQueryBuilder(
        IRepository<Case, Guid> caseRepository,
        IRepository<CaseAttachment, Guid> attachmentRepository,
        IRepository<IssueGroup, Guid> issueGroupRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        IRepository<IdentityUser, Guid> userRepository,
        IAuthorizationService authorizationService,
        ICurrentUser currentUser)
    {
        _caseRepository = caseRepository;
        _attachmentRepository = attachmentRepository;
        _issueGroupRepository = issueGroupRepository;
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _userRepository = userRepository;
        _authorizationService = authorizationService;
        _currentUser = currentUser;
    }

    public async Task<IQueryable<CaseListDto>> BuildAsync(GetCaseListInput input)
    {
        var cases = await _caseRepository.GetQueryableAsync();

        cases = ApplyFilters(cases, input, _currentUser.Id ?? Guid.Empty);
        cases = await ScopeToCallerAsync(cases);

        return await ProjectAsync(cases);
    }

    /// <summary>Cases the caller may read at all, before any column filter narrows them further.</summary>
    public async Task<IQueryable<Case>> ScopeToCallerAsync(IQueryable<Case> cases)
    {
        if (await _authorizationService.IsGrantedAsync(VBuildingPermissions.Cases.ViewAll))
            return cases;

        // Applied inside the expression tree on purpose: a caller without ViewAll must never be
        // able to page past, count, or otherwise observe a case that is not theirs. "Theirs" is
        // what they raised plus what the coordinator handed to them: intake goes through a single
        // contact point, and a handler only learns of a case once it has been assigned.
        var callerId = _currentUser.Id ?? Guid.Empty;
        return cases.Where(c => c.ReporterUserId == callerId || c.AssigneeUserId == callerId);
    }

    // ---------------- helpers ----------------

    private static IQueryable<Case> ApplyFilters(IQueryable<Case> cases, GetCaseListInput input, Guid callerId)
    {
        if (input.BuildingId is { } buildingId) cases = cases.Where(c => c.BuildingId == buildingId);
        if (input.CaseType is { } caseType) cases = cases.Where(c => c.CaseType == caseType);
        if (input.Status is { } status) cases = cases.Where(c => c.Status == status);
        if (input.Priority is { } priority) cases = cases.Where(c => c.Priority == priority);
        if (input.IssueGroupId is { } groupId) cases = cases.Where(c => c.IssueGroupId == groupId);
        if (input.Department is { } department) cases = cases.Where(c => c.Department == department);
        if (input.AssigneeUserId is { } assignee) cases = cases.Where(c => c.AssigneeUserId == assignee);
        if (input.OnlyMine) cases = cases.Where(c => c.AssigneeUserId == callerId);
        if (input.ReportedByMe) cases = cases.Where(c => c.ReporterUserId == callerId);
        if (input.OnlyOverdue) cases = ApplySlaBreach(cases);

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            cases = cases.Where(c =>
                c.Code.Contains(filter) ||
                c.Content.Contains(filter) ||
                c.LocationText.Contains(filter));
        }

        return cases;
    }

    /// <summary>
    /// Repeats Case.IsSlaBreached as an expression. The property itself reads DateTime.UtcNow and
    /// calls into the state machine, neither of which SQL can translate, so filtering on the
    /// materialised rows would break paging and the totals above the list.
    /// </summary>
    private static IQueryable<Case> ApplySlaBreach(IQueryable<Case> cases)
    {
        var now = DateTime.UtcNow;

        return cases.Where(c =>
            (c.RespondedAt != null && c.RespondedAt > c.SlaDueAt) ||
            (c.RespondedAt == null && now > c.SlaDueAt &&
             c.Status != CaseStatus.Closed && c.Status != CaseStatus.Rejected));
    }

    private async Task<IQueryable<CaseListDto>> ProjectAsync(IQueryable<Case> cases)
    {
        var attachments = await _attachmentRepository.GetQueryableAsync();
        var issueGroups = await _issueGroupRepository.GetQueryableAsync();
        var buildings = await _buildingRepository.GetQueryableAsync();
        var floors = await _floorRepository.GetQueryableAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();
        var residents = await _residentRepository.GetQueryableAsync();
        var users = await _userRepository.GetQueryableAsync();

        return from subject in cases
               join issueGroup in issueGroups on subject.IssueGroupId equals issueGroup.Id
               join building in buildings on subject.BuildingId equals building.Id
               select new CaseListDto
               {
                   Id = subject.Id,
                   Code = subject.Code,
                   CaseType = subject.CaseType,
                   Status = subject.Status,
                   Priority = subject.Priority,
                   IssueGroupId = issueGroup.Id,
                   IssueGroupCode = issueGroup.Code,
                   IssueGroupName = issueGroup.Name,
                   Department = subject.Department,
                   BuildingId = building.Id,
                   BuildingName = building.Name,
                   FloorId = subject.FloorId,
                   FloorName = floors.Where(f => f.Id == subject.FloorId)
                       .Select(f => f.Name).FirstOrDefault(),
                   LocationApartmentId = subject.LocationApartmentId,
                   LocationApartmentCode = apartments.Where(a => a.Id == subject.LocationApartmentId)
                       .Select(a => a.Code).FirstOrDefault(),
                   LocationText = subject.LocationText,
                   Content = subject.Content,
                   ReporterUserId = subject.ReporterUserId,
                   ReporterKind = subject.ReporterKind,
                   ReporterName = residents.Where(r => r.Id == subject.ReporterResidentId)
                       .Select(r => r.FullName).FirstOrDefault(),
                   ReporterPhone = residents.Where(r => r.Id == subject.ReporterResidentId)
                       .Select(r => r.Phone).FirstOrDefault(),
                   ReporterApartmentCode = apartments.Where(a => a.Id == subject.ReporterApartmentId)
                       .Select(a => a.Code).FirstOrDefault(),
                   AssigneeUserId = subject.AssigneeUserId,
                   AssigneeName = users.Where(u => u.Id == subject.AssigneeUserId)
                       .Select(u => u.Name ?? u.UserName).FirstOrDefault(),
                   AssignedAt = subject.AssignedAt,
                   ReportedAt = subject.ReportedAt,
                   SlaMinutes = subject.SlaMinutes,
                   SlaDueAt = subject.SlaDueAt,
                   RespondedAt = subject.RespondedAt,
                   Eta = subject.Eta,
                   NextUpdateAt = subject.NextUpdateAt,
                   ResolvedAt = subject.ResolvedAt,
                   ClosedAt = subject.ClosedAt,
                   IsEmergency = subject.IsEmergency,
                   IsEscalated = subject.IsEscalated,
                   VerificationResult = subject.VerificationResult,
                   AttachmentCount = attachments.Count(a => a.CaseId == subject.Id)
               };
    }
}
