using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings.Dtos;
using VBuilding.Features;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Buildings;

[Authorize(VBuildingPermissions.Floors.Default)]
public class FloorAppService : VBuildingAppService
{
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly ApartmentManager _apartmentManager;
    private readonly PlanLimitChecker _planLimits;

    public FloorAppService(
        IRepository<Floor, Guid> floorRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        ApartmentManager apartmentManager,
        PlanLimitChecker planLimits)
    {
        _floorRepository = floorRepository;
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
        _apartmentManager = apartmentManager;
        _planLimits = planLimits;
    }

    public async Task<ListResultDto<FloorDto>> GetListAsync(Guid? buildingId = null)
    {
        var floors = await _floorRepository.GetQueryableAsync();
        var buildings = await _buildingRepository.GetQueryableAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();

        if (buildingId is { } id) floors = floors.Where(f => f.BuildingId == id);

        var query = from floor in floors
                    join building in buildings on floor.BuildingId equals building.Id
                    orderby building.Code, floor.Level
                    select new FloorDto
                    {
                        Id = floor.Id,
                        BuildingId = building.Id,
                        BuildingName = building.Name,
                        Name = floor.Name,
                        Level = floor.Level,
                        ApartmentCount = apartments.Count(a => a.FloorId == floor.Id)
                    };

        return new ListResultDto<FloorDto>(await AsyncExecuter.ToListAsync(query));
    }

    [Authorize(VBuildingPermissions.Floors.Create)]
    public async Task<FloorDto> CreateAsync(CreateUpdateFloorDto input)
    {
        var building = await _buildingRepository.GetAsync(input.BuildingId);
        var floor = await _apartmentManager.CreateFloorAsync(building.Id, input.Name, input.Level);

        await _floorRepository.InsertAsync(floor, autoSave: true);

        return new FloorDto
        {
            Id = floor.Id,
            BuildingId = building.Id,
            BuildingName = building.Name,
            Name = floor.Name,
            Level = floor.Level
        };
    }

    /// <summary>
    /// Bulk-creates floors and apartments over a range of levels. Existing records are skipped,
    /// so it can be run repeatedly without creating duplicates.
    /// </summary>
    [Authorize(VBuildingPermissions.Floors.Create)]
    public async Task<GenerateFloorsResultDto> GenerateAsync(GenerateFloorsDto input)
    {
        if (input.ToLevel < input.FromLevel)
            throw new UserFriendlyException(L["InvalidFloorRange"]);

        var building = await _buildingRepository.GetAsync(input.BuildingId);

        var existingFloors = (await _floorRepository.GetListAsync(f => f.BuildingId == building.Id))
            .ToDictionary(f => f.Level, f => f);
        var existingCodes = (await _apartmentRepository.GetListAsync(a => a.BuildingId == building.Id))
            .Select(a => a.Code).ToHashSet(StringComparer.OrdinalIgnoreCase);

        var prefix = input.CodePrefix.IsNullOrWhiteSpace() ? "A" : input.CodePrefix.Trim();
        await CheckApartmentQuotaAsync(CountPlannedApartments(input, prefix, existingCodes));

        var created = 0;
        var skipped = 0;
        var newApartments = new List<Apartment>();

        for (var level = input.FromLevel; level <= input.ToLevel; level++)
        {
            if (!existingFloors.TryGetValue(level, out var floor))
            {
                floor = new Floor(GuidGenerator.Create(), CurrentTenant.Id, building.Id, L["DefaultFloorName", level], level);
                await _floorRepository.InsertAsync(floor, autoSave: true);
                existingFloors[level] = floor;
                created++;
            }
            else
            {
                skipped++;
            }

            for (var i = 1; i <= input.ApartmentsPerFloor; i++)
            {
                var code = BuildApartmentCode(prefix, level, i);
                if (!existingCodes.Add(code))
                {
                    skipped++;
                    continue;
                }

                newApartments.Add(new Apartment(GuidGenerator.Create(), CurrentTenant.Id,
                    building.Id, floor.Id, code));
                created++;
            }
        }

        if (newApartments.Count > 0)
            await _apartmentRepository.InsertManyAsync(newApartments, autoSave: true);

        building.NumberOfFloors = await _floorRepository.CountAsync(f => f.BuildingId == building.Id);
        await _buildingRepository.UpdateAsync(building, autoSave: true);

        return new GenerateFloorsResultDto { CreatedCount = created, SkippedCount = skipped };
    }

    [Authorize(VBuildingPermissions.Floors.Edit)]
    public async Task UpdateAsync(Guid id, CreateUpdateFloorDto input)
    {
        var floor = await _floorRepository.GetAsync(id);

        // The level is part of the floor's identity inside a building, so a change has to
        // be checked against the other floors before it is applied.
        if (floor.Level != input.Level)
        {
            if (await _floorRepository.AnyAsync(f =>
                    f.BuildingId == floor.BuildingId && f.Level == input.Level && f.Id != id))
                throw new BusinessException(VBuildingDomainErrorCodes.FloorLevelAlreadyExists)
                    .WithData("0", input.Level);

            floor.ChangeLevel(input.Level);
        }

        floor.SetName(input.Name);
        await _floorRepository.UpdateAsync(floor, autoSave: true);
    }

    [Authorize(VBuildingPermissions.Floors.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        if (await _apartmentRepository.AnyAsync(a => a.FloorId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.FloorHasApartments);

        await _floorRepository.DeleteAsync(id);
    }

    // ---------------- helpers ----------------

    private static string BuildApartmentCode(string prefix, int level, int index) =>
        $"{prefix}{level:00}.{index:00}";

    /// <summary>
    /// How many apartments the request would actually add: the codes that do not exist yet.
    /// Counted against a copy of the code set so nothing is consumed before the quota is known.
    /// </summary>
    private static int CountPlannedApartments(
        GenerateFloorsDto input, string prefix, HashSet<string> existingCodes)
    {
        var planned = new HashSet<string>(existingCodes, StringComparer.OrdinalIgnoreCase);
        var count = 0;

        for (var level = input.FromLevel; level <= input.ToLevel; level++)
        {
            for (var index = 1; index <= input.ApartmentsPerFloor; index++)
            {
                if (planned.Add(BuildApartmentCode(prefix, level, index))) count++;
            }
        }

        return count;
    }

    /// <summary>
    /// Refuses the whole batch when it would cross the plan's apartment ceiling.
    ///
    /// A generator that filled a workspace up to the limit and stopped halfway would leave a
    /// building with floors numbered to twenty and apartments up to twelve, which nobody asked
    /// for and nobody can undo in one action. So the count handed to the checker is "what would
    /// exist, minus one": the checker permits exactly as many as it is given, and this makes the
    /// whole batch the unit being permitted.
    /// </summary>
    private async Task CheckApartmentQuotaAsync(int plannedCount)
    {
        if (plannedCount == 0) return;

        var existing = await _apartmentRepository.GetCountAsync();

        await _planLimits.CheckLimitAsync(VBuildingFeatures.Limits.MaxApartments,
            existing + plannedCount - 1, L["Resource:Apartments"].Value,
            VBuildingFeatures.FreeTier.MaxApartments);
    }
}
