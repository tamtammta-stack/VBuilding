using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings;
using VBuilding.Cases.Dtos;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;
using Volo.Abp.Uow;
using Volo.Abp.Users;

namespace VBuilding.Cases;

/// <summary>
/// Vụ việc — raising a case, following it, and every move management makes on it.
///
/// Two rules of the specification are enforced on every path through this class. Reading is
/// narrowed to the caller's own cases unless they hold ViewAll, and that narrowing happens inside
/// the query rather than after it, so an unauthorised case cannot even be counted. Writing is
/// split into the exact powers of the permission matrix: assigning, retiming, processing and
/// closing are four different permissions and are never bundled.
/// </summary>
[Authorize(VBuildingPermissions.Cases.Default)]
public class CaseAppService : VBuildingAppService
{
    private readonly IRepository<Case, Guid> _caseRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly CaseManager _caseManager;
    private readonly CaseQueryBuilder _queryBuilder;
    private readonly CaseDtoMapper _dtoMapper;
    private readonly IUnitOfWorkManager _unitOfWorkManager;

    public CaseAppService(
        IRepository<Case, Guid> caseRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<IdentityUser, Guid> userRepository,
        CaseManager caseManager,
        CaseQueryBuilder queryBuilder,
        CaseDtoMapper dtoMapper,
        IUnitOfWorkManager unitOfWorkManager)
    {
        _caseRepository = caseRepository;
        _apartmentRepository = apartmentRepository;
        _userRepository = userRepository;
        _caseManager = caseManager;
        _queryBuilder = queryBuilder;
        _dtoMapper = dtoMapper;
        _unitOfWorkManager = unitOfWorkManager;
    }

    // ---------------- reading ----------------

    public async Task<PagedResultDto<CaseListDto>> GetListAsync(GetCaseListInput input)
    {
        var query = await _queryBuilder.BuildAsync(input);

        var totalCount = await AsyncExecuter.CountAsync(query);
        var items = await AsyncExecuter.ToListAsync(
            query.OrderByDescending(x => x.ReportedAt)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount));

        return new PagedResultDto<CaseListDto>(totalCount, await _dtoMapper.PrepareAsync(items));
    }

    /// <summary>
    /// Danh sách điều phối: what is still open, worst first, with the counters above it.
    ///
    /// The rows are materialised before they are sorted because the ordering key — whether the
    /// response commitment was missed — is computed from the current time and cannot be expressed
    /// in SQL. To keep that safe the query is narrowed to the open cases first, so what comes back
    /// is a screenful of live work rather than the whole history of the building.
    /// </summary>
    public async Task<CaseBoardDto> GetBoardAsync(GetCaseListInput input)
    {
        var query = await _queryBuilder.BuildAsync(input);

        var openQuery = query.Where(c =>
            c.Status != CaseStatus.Closed && c.Status != CaseStatus.Rejected);

        var open = await _dtoMapper.PrepareAsync(await AsyncExecuter.ToListAsync(openQuery));

        return new CaseBoardDto
        {
            TotalCount = open.Count,
            OpenCount = open.Count,
            SlaBreachedCount = open.Count(r => r.IsSlaBreached),
            EmergencyCount = open.Count(r => r.IsEmergency),
            ResolvedTodayCount = await CountResolvedTodayAsync(query),
            Items = open
                .OrderByDescending(r => r.IsSlaBreached)
                .ThenByDescending(r => r.Priority)
                .ThenBy(r => r.ReportedAt)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount)
                .ToList()
        };
    }

    /// <summary>
    /// Counted in the database rather than from the materialised rows, which now hold only the
    /// open cases. The day boundary is the local one an operator reads off the wall clock, not
    /// midnight UTC, which in UTC+7 would roll the figure over at seven in the morning.
    /// </summary>
    private async Task<int> CountResolvedTodayAsync(IQueryable<CaseListDto> query)
    {
        var localMidnight = DateTime.Now.Date;
        var from = localMidnight.ToUniversalTime();
        var to = from.AddDays(1);

        return await AsyncExecuter.CountAsync(
            query.Where(c => c.ResolvedAt != null && c.ResolvedAt >= from && c.ResolvedAt < to));
    }

    public async Task<CaseDetailDto> GetAsync(Guid id)
    {
        var query = await _queryBuilder.BuildAsync(new GetCaseListInput());
        var summary = await AsyncExecuter.FirstOrDefaultAsync(query.Where(x => x.Id == id))
                      ?? throw new EntityNotFoundException(typeof(Case), id);

        var prepared = await _dtoMapper.PrepareAsync(new List<CaseListDto> { summary });
        var detail = ObjectMapper.Map<CaseListDto, CaseDetailDto>(prepared[0]);

        var subject = await _caseRepository.GetAsync(id);
        detail.Cause = subject.Cause;
        detail.HandlingMethod = subject.HandlingMethod;
        detail.FinalResult = subject.FinalResult;
        detail.EmergencyNote = subject.EmergencyNote;

        return await _dtoMapper.FillChildrenAsync(detail, subject.ReporterUserId);
    }

    /// <summary>The moves the state machine allows from here, so the UI offers exactly those buttons.</summary>
    public async Task<ListResultDto<CaseStatus>> GetNextStatusesAsync(Guid id)
    {
        var subject = await LoadAsync(id);
        return new ListResultDto<CaseStatus>(CaseStateMachine.NextStatuses(subject.Status).ToList());
    }

    /// <summary>
    /// Cases from the same place or the same issue group in the recent past. Reserved for callers
    /// who may read every case, because it is by definition other people's history.
    /// </summary>
    [Authorize(VBuildingPermissions.Cases.ViewAll)]
    public async Task<ListResultDto<CaseListDto>> GetRelatedHistoryAsync(Guid id)
    {
        var subject = await LoadAsync(id);
        var relatedIds = (await _caseManager.GetRelatedHistoryAsync(subject)).Select(c => c.Id).ToList();

        var query = await _queryBuilder.BuildAsync(new GetCaseListInput());
        var rows = await AsyncExecuter.ToListAsync(
            query.Where(x => relatedIds.Contains(x.Id)).OrderByDescending(x => x.ReportedAt));

        return new ListResultDto<CaseListDto>(await _dtoMapper.PrepareAsync(rows));
    }

    // ---------------- creating ----------------

    [Authorize(VBuildingPermissions.Cases.Create)]
    public async Task<CaseDetailDto> CreateAsync(CreateCaseDto input)
    {
        var subject = await _caseManager.CreateAsync(CurrentUser.GetId(), input.BuildingId,
            input.IssueGroupId, input.LocationText, input.Content);
        subject.SetReporterKind(input.ReporterKind);

        // The manager defaults the location to the reporter's own apartment; an explicit choice wins.
        var apartmentId = input.LocationApartmentId ?? subject.LocationApartmentId;
        subject.SetLocation(await ResolveFloorAsync(input.FloorId, apartmentId), apartmentId);

        // The manager inserted without saving, and the read below runs a fresh query.
        await FlushAsync();
        return await GetAsync(subject.Id);
    }

    // ---------------- handling ----------------

    [Authorize(VBuildingPermissions.Cases.Process)]
    public async Task<CaseDetailDto> ReceiveAsync(Guid id) =>
        await SaveAsync((await LoadAsync(id)).ChangeStatus(CaseStatus.Received, CurrentUser.Id));

    /// <summary>
    /// Moves the case between the working states.
    ///
    /// The three outcome states are deliberately not reachable here. Each of them carries a
    /// mandatory field the specification requires — cách xử lý when resolving, kết quả cuối cùng
    /// when closing or rejecting — and each sits behind a different permission. Letting this
    /// endpoint set them would both skip those checks and let a staff member close a case, which
    /// the permission matrix reserves for the coordinator.
    /// </summary>
    [Authorize(VBuildingPermissions.Cases.Process)]
    public async Task<CaseDetailDto> ChangeStatusAsync(Guid id, ChangeCaseStatusDto input)
    {
        if (CaseStateMachine.IsFinished(input.Status))
            throw new BusinessException(VBuildingDomainErrorCodes.CaseUseOutcomeEndpoint)
                .WithData("Status", input.Status.ToString());

        return await SaveAsync((await LoadAsync(id)).ChangeStatus(input.Status, CurrentUser.Id));
    }

    [Authorize(VBuildingPermissions.Cases.Assign)]
    public async Task<CaseDetailDto> AssignAsync(Guid id, AssignCaseDto input)
    {
        var subject = await LoadAsync(id);
        await _userRepository.GetAsync(input.UserId); // fails fast when the user does not exist

        return await SaveAsync(subject.AssignTo(input.UserId, input.Department, CurrentUser.Id));
    }

    /// <summary>
    /// Priority is a handling decision, so it rides with the processing permission rather than
    /// with assignment: whoever works the case may raise it when they see what it really is.
    /// </summary>
    [Authorize(VBuildingPermissions.Cases.Process)]
    public async Task<CaseDetailDto> SetPriorityAsync(Guid id, SetCasePriorityDto input) =>
        await SaveAsync((await LoadAsync(id)).SetPriority(input.Priority, CurrentUser.Id));

    [Authorize(VBuildingPermissions.Cases.Process)]
    public async Task<CaseDetailDto> RecordVerificationAsync(Guid id, RecordCaseVerificationDto input) =>
        await SaveAsync((await LoadAsync(id)).RecordVerification(input.Result, input.Cause, CurrentUser.Id));

    [Authorize(VBuildingPermissions.Cases.ChangeEta)]
    public async Task<CaseDetailDto> SetEtaAsync(Guid id, SetEtaDto input)
    {
        var subject = await LoadAsync(id);
        subject.SetEta(GuidGenerator.Create(), input.Eta, input.Reason, input.CurrentSituation,
            CurrentUser.Id);

        return await SaveAsync(subject);
    }

    [Authorize(VBuildingPermissions.Cases.ChangeEta)]
    public async Task<CaseDetailDto> ScheduleNextUpdateAsync(Guid id, ScheduleNextUpdateDto input) =>
        await SaveAsync((await LoadAsync(id)).ScheduleNextUpdate(input.At, CurrentUser.Id));

    /// <summary>
    /// Ghi chú. Which permission is required depends on the audience, so the check runs here
    /// instead of on the attribute: an internal note is management-only by definition.
    /// </summary>
    public async Task<CaseDetailDto> AddNoteAsync(Guid id, AddCaseNoteDto input)
    {
        await AuthorizationService.CheckAsync(input.IsInternal
            ? VBuildingPermissions.Cases.InternalNote
            : VBuildingPermissions.Cases.PublicNote);

        var subject = await LoadAsync(id);
        subject.AddNote(GuidGenerator.Create(), CurrentUser.Id, input.Content, input.IsInternal);

        return await SaveAsync(subject);
    }

    // ---------------- outcome ----------------

    [Authorize(VBuildingPermissions.Cases.ProposeResolution)]
    public async Task<CaseDetailDto> ResolveAsync(Guid id, ResolveCaseDto input) =>
        await SaveAsync((await LoadAsync(id))
            .Resolve(input.HandlingMethod, input.FinalResult, CurrentUser.Id));

    [Authorize(VBuildingPermissions.Cases.Close)]
    public async Task<CaseDetailDto> CloseAsync(Guid id, CloseCaseDto input) =>
        await SaveAsync((await LoadAsync(id)).Close(input.FinalResult, CurrentUser.Id));

    [Authorize(VBuildingPermissions.Cases.Close)]
    public async Task<CaseDetailDto> RejectAsync(Guid id, CloseCaseDto input) =>
        await SaveAsync((await LoadAsync(id)).Reject(input.FinalResult, CurrentUser.Id));

    [Authorize(VBuildingPermissions.Cases.Escalate)]
    public async Task<CaseDetailDto> EscalateAsync(Guid id, EscalateCaseDto input) =>
        await SaveAsync((await LoadAsync(id)).Escalate(CurrentUser.Id, input.Reason));

    [Authorize(VBuildingPermissions.Cases.Emergency)]
    public async Task<CaseDetailDto> DeclareEmergencyAsync(Guid id, DeclareEmergencyDto input) =>
        await SaveAsync((await LoadAsync(id)).DeclareEmergency(input.Note, CurrentUser.Id));

    // ---------------- helpers ----------------

    /// <summary>
    /// Loads a case the caller is allowed to touch. The scope filter is applied here too, so a
    /// caller without ViewAll gets "not found" rather than a case they were never shown.
    /// </summary>
    private async Task<Case> LoadAsync(Guid id)
    {
        var scoped = await _queryBuilder.ScopeToCallerAsync(await _caseRepository.GetQueryableAsync());

        return await AsyncExecuter.FirstOrDefaultAsync(scoped.Where(c => c.Id == id))
               ?? throw new EntityNotFoundException(typeof(Case), id);
    }

    private async Task<CaseDetailDto> SaveAsync(Case subject)
    {
        await _caseRepository.UpdateAsync(subject, autoSave: true);
        return await GetAsync(subject.Id);
    }

    /// <summary>Falls back to the floor of the apartment when the caller did not pass one.</summary>
    private async Task<Guid?> ResolveFloorAsync(Guid? floorId, Guid? apartmentId)
    {
        if (floorId is not null) return floorId;
        if (apartmentId is not { } id) return null;

        var apartment = await _apartmentRepository.FindAsync(id);
        return apartment?.FloorId;
    }

    private async Task FlushAsync()
    {
        if (_unitOfWorkManager.Current is { } unitOfWork) await unitOfWork.SaveChangesAsync();
    }
}
