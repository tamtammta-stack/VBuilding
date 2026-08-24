using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings;
using VBuilding.Maintenance.Dtos;
using VBuilding.Permissions;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;

namespace VBuilding.Maintenance;

/// <summary>Maintenance tickets: reporting, assigning, moving through statuses and commenting.</summary>
[Authorize(VBuildingPermissions.MaintenanceRequests.Default)]
public class MaintenanceAppService : VBuildingAppService
{
    private readonly IRepository<MaintenanceRequest, Guid> _requestRepository;
    private readonly IRepository<MaintenanceComment, Guid> _commentRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly MaintenanceManager _maintenanceManager;

    public MaintenanceAppService(
        IRepository<MaintenanceRequest, Guid> requestRepository,
        IRepository<MaintenanceComment, Guid> commentRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<IdentityUser, Guid> userRepository,
        MaintenanceManager maintenanceManager)
    {
        _requestRepository = requestRepository;
        _commentRepository = commentRepository;
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _apartmentRepository = apartmentRepository;
        _userRepository = userRepository;
        _maintenanceManager = maintenanceManager;
    }

    public async Task<PagedResultDto<MaintenanceRequestDto>> GetListAsync(GetMaintenanceListDto input)
    {
        var query = await BuildQueryAsync(input);

        var totalCount = await AsyncExecuter.CountAsync(query);
        var items = await AsyncExecuter.ToListAsync(
            query.OrderByDescending(x => x.Priority)
                .ThenBy(x => x.DueDate)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount));

        return new PagedResultDto<MaintenanceRequestDto>(totalCount, MarkOverdue(items));
    }

    /// <summary>Same data grouped by floor, which is how the maintenance board is laid out.</summary>
    public async Task<ListResultDto<MaintenanceFloorGroupDto>> GetGroupedByFloorAsync(GetMaintenanceListDto input)
    {
        var query = await BuildQueryAsync(input);
        var rows = MarkOverdue(await AsyncExecuter.ToListAsync(query));

        var groups = rows
            .GroupBy(r => new { r.FloorId, r.FloorName, r.FloorLevel })
            .OrderByDescending(g => g.Key.FloorLevel ?? int.MinValue)
            .Select(g => new MaintenanceFloorGroupDto
            {
                FloorId = g.Key.FloorId,
                FloorName = g.Key.FloorName ?? L["Unassigned"],
                Level = g.Key.FloorLevel ?? 0,
                HighCount = g.Count(r => r.Priority >= MaintenancePriority.High),
                NormalCount = g.Count(r => r.Priority == MaintenancePriority.Normal),
                LowCount = g.Count(r => r.Priority == MaintenancePriority.Low),
                Requests = g.OrderBy(r => r.Code).ToList()
            })
            .ToList();

        return new ListResultDto<MaintenanceFloorGroupDto>(groups);
    }

    public async Task<MaintenanceSummaryDto> GetSummaryAsync(GetMaintenanceListDto input)
    {
        // Status filters would distort the counters, so they are ignored here on purpose.
        var query = await BuildQueryAsync(new GetMaintenanceListDto
        {
            BuildingId = input.BuildingId,
            MaxResultCount = int.MaxValue
        });

        var rows = MarkOverdue(await AsyncExecuter.ToListAsync(query));

        return new MaintenanceSummaryDto
        {
            TotalCount = rows.Count,
            InProgressCount = rows.Count(r => r.Status is MaintenanceStatus.Assigned or MaintenanceStatus.InProgress),
            CompletedCount = rows.Count(r => r.Status is MaintenanceStatus.Completed or MaintenanceStatus.Closed),
            OverdueCount = rows.Count(r => r.IsOverdue)
        };
    }

    public async Task<MaintenanceRequestDetailDto> GetAsync(Guid id)
    {
        var summary = await AsyncExecuter.FirstOrDefaultAsync(
                          (await BuildQueryAsync(new GetMaintenanceListDto())).Where(x => x.Id == id))
                      ?? throw new EntityNotFoundException(typeof(MaintenanceRequest), id);

        MarkOverdue(new List<MaintenanceRequestDto> { summary });

        var detail = ObjectMapper.Map<MaintenanceRequestDto, MaintenanceRequestDetailDto>(summary);

        var comments = await _commentRepository.GetListAsync(c => c.RequestId == id);
        var authorIds = comments.Where(c => c.AuthorUserId.HasValue).Select(c => c.AuthorUserId!.Value).ToList();
        var authors = await _userRepository.GetListAsync(u => authorIds.Contains(u.Id));

        detail.Comments = comments
            .OrderBy(c => c.CreationTime)
            .Select(c => new MaintenanceCommentDto
            {
                Id = c.Id,
                AuthorUserId = c.AuthorUserId,
                AuthorUserName = authors.FirstOrDefault(u => u.Id == c.AuthorUserId)?.UserName,
                Content = c.Content,
                CreationTime = c.CreationTime
            })
            .ToList();

        return detail;
    }

    [Authorize(VBuildingPermissions.MaintenanceRequests.Create)]
    public async Task<MaintenanceRequestDetailDto> CreateAsync(CreateMaintenanceRequestDto input)
    {
        var building = await _buildingRepository.GetAsync(input.BuildingId);

        var request = await _maintenanceManager.CreateAsync(
            building, input.Title, input.Category, input.Priority);

        request.Description = input.Description;
        request.ApartmentId = input.ApartmentId;
        request.FloorId = await ResolveFloorAsync(input.FloorId, input.ApartmentId);

        await _requestRepository.InsertAsync(request, autoSave: true);
        return await GetAsync(request.Id);
    }

    [Authorize(VBuildingPermissions.MaintenanceRequests.Edit)]
    public async Task<MaintenanceRequestDetailDto> UpdateAsync(Guid id, UpdateMaintenanceRequestDto input)
    {
        var request = await _requestRepository.GetAsync(id);

        request.SetTitle(input.Title);
        request.Description = input.Description;
        request.Category = input.Category;
        request.ApartmentId = input.ApartmentId;
        request.FloorId = await ResolveFloorAsync(input.FloorId, input.ApartmentId);

        if (request.Priority != input.Priority)
            request.SetPriority(input.Priority, request.CreationTime);

        await _requestRepository.UpdateAsync(request, autoSave: true);
        return await GetAsync(id);
    }

    [Authorize(VBuildingPermissions.MaintenanceRequests.Assign)]
    public async Task<MaintenanceRequestDetailDto> AssignAsync(Guid id, AssignMaintenanceDto input)
    {
        var request = await _requestRepository.GetAsync(id);
        await _userRepository.GetAsync(input.UserId); // fails fast when the user does not exist

        request.AssignTo(input.UserId);
        await _requestRepository.UpdateAsync(request, autoSave: true);

        return await GetAsync(id);
    }

    [Authorize(VBuildingPermissions.MaintenanceRequests.Process)]
    public async Task<MaintenanceRequestDetailDto> ChangeStatusAsync(Guid id, ChangeMaintenanceStatusDto input)
    {
        var request = await _requestRepository.GetAsync(id);
        request.ChangeStatus(input.Status, input.Resolution);

        await _requestRepository.UpdateAsync(request, autoSave: true);
        return await GetAsync(id);
    }

    public async Task<MaintenanceRequestDetailDto> AddCommentAsync(Guid id, AddMaintenanceCommentDto input)
    {
        var request = await _requestRepository.GetAsync(id);
        request.AddComment(GuidGenerator.Create(), CurrentUser.Id, input.Content);

        await _requestRepository.UpdateAsync(request, autoSave: true);
        return await GetAsync(id);
    }

    [Authorize(VBuildingPermissions.MaintenanceRequests.Delete)]
    public async Task DeleteAsync(Guid id) => await _requestRepository.DeleteAsync(id);

    // ---------------- helpers ----------------

    /// <summary>Falls back to the floor of the apartment when the caller did not pass one.</summary>
    private async Task<Guid?> ResolveFloorAsync(Guid? floorId, Guid? apartmentId)
    {
        if (floorId is not null) return floorId;
        if (apartmentId is not { } id) return null;

        var apartment = await _apartmentRepository.FindAsync(id);
        return apartment?.FloorId;
    }

    /// <summary>IsOverdue is computed, so it is filled in after the data leaves SQL.</summary>
    private static List<MaintenanceRequestDto> MarkOverdue(List<MaintenanceRequestDto> rows)
    {
        var now = DateTime.UtcNow;

        foreach (var row in rows)
        {
            row.IsOverdue = row.Status is not (MaintenanceStatus.Completed or MaintenanceStatus.Closed
                or MaintenanceStatus.Rejected) && now > row.DueDate;
        }

        return rows;
    }

    private async Task<IQueryable<MaintenanceRequestDto>> BuildQueryAsync(GetMaintenanceListDto input)
    {
        var requests = await _requestRepository.GetQueryableAsync();
        var buildings = await _buildingRepository.GetQueryableAsync();
        var floors = await _floorRepository.GetQueryableAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();
        var users = await _userRepository.GetQueryableAsync();

        if (input.BuildingId is { } buildingId) requests = requests.Where(r => r.BuildingId == buildingId);
        if (input.FloorId is { } floorId) requests = requests.Where(r => r.FloorId == floorId);
        if (input.ApartmentId is { } apartmentId) requests = requests.Where(r => r.ApartmentId == apartmentId);
        if (input.Status is { } status) requests = requests.Where(r => r.Status == status);
        if (input.Priority is { } priority) requests = requests.Where(r => r.Priority == priority);
        if (input.Category is { } category) requests = requests.Where(r => r.Category == category);
        if (input.AssignedToUserId is { } userId) requests = requests.Where(r => r.AssignedToUserId == userId);

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            requests = requests.Where(r =>
                r.Code.Contains(filter) ||
                r.Title.Contains(filter) ||
                apartments.Any(a => a.Id == r.ApartmentId && a.Code.Contains(filter)));
        }

        return from request in requests
               join building in buildings on request.BuildingId equals building.Id
               select new MaintenanceRequestDto
               {
                   Id = request.Id,
                   Code = request.Code,
                   BuildingId = building.Id,
                   BuildingName = building.Name,
                   FloorId = request.FloorId,
                   FloorName = floors.Where(f => f.Id == request.FloorId).Select(f => f.Name).FirstOrDefault(),
                   FloorLevel = floors.Where(f => f.Id == request.FloorId).Select(f => (int?)f.Level).FirstOrDefault(),
                   ApartmentId = request.ApartmentId,
                   ApartmentCode = apartments.Where(a => a.Id == request.ApartmentId).Select(a => a.Code).FirstOrDefault(),
                   Title = request.Title,
                   Description = request.Description,
                   Category = request.Category,
                   Priority = request.Priority,
                   Status = request.Status,
                   AssignedToUserId = request.AssignedToUserId,
                   AssignedToUserName = users.Where(u => u.Id == request.AssignedToUserId)
                       .Select(u => u.Name ?? u.UserName).FirstOrDefault(),
                   CreationTime = request.CreationTime,
                   DueDate = request.DueDate,
                   CompletedAt = request.CompletedAt,
                   Resolution = request.Resolution
               };
    }
}
