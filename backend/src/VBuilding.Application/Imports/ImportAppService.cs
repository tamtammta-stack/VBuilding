using ClosedXML.Excel;
using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings;
using VBuilding.Features;
using VBuilding.Imports.Dtos;
using VBuilding.Permissions;
using VBuilding.Residents;
using Volo.Abp;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Imports;

/// <summary>
/// Imports master data from Excel. Failing rows are reported individually and skipped,
/// while valid rows are still saved so the user does not have to fix the whole file.
/// Not exposed over HTTP directly because it takes a Stream; see ImportController in the host layer.
/// </summary>
[RemoteService(false)]
[Authorize(VBuildingPermissions.Import.Default)]
public class ImportAppService : VBuildingAppService
{
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly ImportTemplateBuilder _templateBuilder;
    private readonly PlanLimitChecker _planLimits;

    public ImportAppService(
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        ImportTemplateBuilder templateBuilder,
        PlanLimitChecker planLimits)
    {
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _templateBuilder = templateBuilder;
        _planLimits = planLimits;
    }

    /// <summary>
    /// The templates are gated with the import itself. Handing out a spreadsheet the workspace
    /// cannot upload afterwards is a worse experience than saying no at the download.
    /// </summary>
    public async Task<byte[]> BuildApartmentTemplateAsync()
    {
        await CheckModuleAsync();
        return _templateBuilder.BuildApartmentTemplate();
    }

    public async Task<byte[]> BuildResidentTemplateAsync()
    {
        await CheckModuleAsync();
        return _templateBuilder.BuildResidentTemplate();
    }

    public async Task<ImportResultDto> ImportApartmentsAsync(Guid buildingId, Stream file)
    {
        await CheckModuleAsync();

        var building = await _buildingRepository.GetAsync(buildingId);

        var floors = (await _floorRepository.GetListAsync(f => f.BuildingId == buildingId))
            .ToDictionary(f => f.Level, f => f);
        var existingCodes = (await _apartmentRepository.GetListAsync(a => a.BuildingId == buildingId))
            .Select(a => a.Code).ToHashSet(StringComparer.OrdinalIgnoreCase);

        var result = new ImportResultDto();
        var newApartments = new List<Apartment>();

        foreach (var (row, index) in ExcelCellParser.ReadRows(file))
        {
            result.TotalRows++;
            try
            {
                var apartment = await ReadApartmentRowAsync(row, building, floors, existingCodes);
                if (apartment is null)
                {
                    result.SkippedCount++;
                    continue;
                }

                newApartments.Add(apartment);
                result.SuccessCount++;
            }
            catch (Exception ex)
            {
                result.Errors.Add(new ImportRowErrorDto(index, ex.Message));
            }
        }

        if (newApartments.Count > 0)
        {
            await CheckApartmentQuotaAsync(newApartments.Count);
            await _apartmentRepository.InsertManyAsync(newApartments, autoSave: true);
        }

        building.NumberOfFloors = await _floorRepository.CountAsync(f => f.BuildingId == buildingId);
        await _buildingRepository.UpdateAsync(building, autoSave: true);

        return result;
    }

    public async Task<ImportResultDto> ImportResidentsAsync(Guid buildingId, Stream file)
    {
        await CheckModuleAsync();

        // Fails fast when the building does not exist, before a single row is parsed.
        await _buildingRepository.GetAsync(buildingId);

        var apartments = (await _apartmentRepository.GetListAsync(a => a.BuildingId == buildingId))
            .ToDictionary(a => a.Code.ToUpperInvariant(), a => a);
        var apartmentIds = apartments.Values.Select(a => a.Id).ToList();

        // Duplicate key: same apartment + same full name, so re-uploading a file does not duplicate data.
        var existingKeys = (await _residentRepository.GetListAsync(r => apartmentIds.Contains(r.ApartmentId)))
            .Select(r => BuildKey(r.ApartmentId, r.FullName))
            .ToHashSet();

        var result = new ImportResultDto();
        var newResidents = new List<Resident>();
        var primaryByApartment = new Dictionary<Guid, Resident>();
        var touchedApartments = new HashSet<Guid>();

        foreach (var (row, index) in ExcelCellParser.ReadRows(file))
        {
            result.TotalRows++;
            try
            {
                var resident = ReadResidentRow(row, apartments, existingKeys);
                if (resident is null)
                {
                    result.SkippedCount++;
                    continue;
                }

                RegisterPrimaryContact(primaryByApartment, resident);
                newResidents.Add(resident);
                touchedApartments.Add(resident.ApartmentId);
                result.SuccessCount++;
            }
            catch (Exception ex)
            {
                result.Errors.Add(new ImportRowErrorDto(index, ex.Message));
            }
        }

        await PersistResidentsAsync(newResidents, primaryByApartment, touchedApartments, apartments);

        return result;
    }

    // ---------------- helpers ----------------

    private async Task CheckModuleAsync() =>
        await _planLimits.CheckEnabledAsync(
            VBuildingFeatures.Modules.ExcelImport, L["Module:ExcelImport"].Value);

    /// <summary>
    /// Refuses the whole upload when its rows would cross the plan's apartment ceiling.
    ///
    /// Having the import module is not the same as having room: a workspace on a tier that
    /// includes Excel import still has a limit, and a five-thousand-row file would otherwise walk
    /// straight past it one InsertMany at a time. The whole file is rejected rather than filled to
    /// the ceiling and truncated, because a half-imported building is a state nobody asked for and
    /// nobody can undo in one action — the same reasoning as FloorAppService, and the count handed
    /// to the checker is likewise "what would exist, minus one" so the file is the unit permitted.
    /// </summary>
    private async Task CheckApartmentQuotaAsync(int plannedCount)
    {
        var existing = await _apartmentRepository.GetCountAsync();

        await _planLimits.CheckLimitAsync(VBuildingFeatures.Limits.MaxApartments,
            existing + plannedCount - 1, L["Resource:Apartments"].Value,
            VBuildingFeatures.FreeTier.MaxApartments);
    }

    /// <summary>
    /// Returns null when the code is already taken, which the caller counts as a skipped row.
    /// A missing floor is created on the fly, so a file may introduce levels that do not exist yet.
    /// </summary>
    private async Task<Apartment?> ReadApartmentRowAsync(
        IXLRow row, Building building, Dictionary<int, Floor> floors, HashSet<string> existingCodes)
    {
        var level = ExcelCellParser.ParseInt(row, 0) ?? throw new FormatException(L["MissingFloorLevel"]);
        var code = ExcelCellParser.Text(row, 1).ToUpperInvariant();

        if (code.IsNullOrWhiteSpace()) throw new FormatException(L["MissingApartmentCode"]);
        if (code.Length > VBuildingConsts.MaxLengths.Code)
            throw new FormatException(L["ValueTooLong", L["ImportColumn:ApartmentCode"].Value,
                VBuildingConsts.MaxLengths.Code]);

        if (!existingCodes.Add(code)) return null;

        if (!floors.TryGetValue(level, out var floor))
        {
            floor = new Floor(GuidGenerator.Create(), CurrentTenant.Id, building.Id,
                L["DefaultFloorName", level], level);
            await _floorRepository.InsertAsync(floor, autoSave: true);
            floors[level] = floor;
        }

        return new Apartment(GuidGenerator.Create(), CurrentTenant.Id, building.Id, floor.Id, code,
            ExcelCellParser.ParseDecimal(row, 2) ?? 0,
            ExcelCellParser.ParseInt(row, 3) ?? 0,
            ExcelCellParser.ParseStatus(ExcelCellParser.Text(row, 4)));
    }

    /// <summary>
    /// Returns null when the apartment already holds someone with the same name, which the caller
    /// counts as a skipped row rather than an error.
    /// </summary>
    private Resident? ReadResidentRow(
        IXLRow row, Dictionary<string, Apartment> apartments, HashSet<string> existingKeys)
    {
        var code = ExcelCellParser.Text(row, 0).ToUpperInvariant();
        if (!apartments.TryGetValue(code, out var apartment))
            throw new KeyNotFoundException(L["ApartmentNotFoundInBuilding", code]);

        var fullName = ExcelCellParser.Text(row, 1);
        if (fullName.IsNullOrWhiteSpace()) throw new FormatException(L["MissingFullName"]);
        if (fullName.Length > VBuildingConsts.MaxLengths.Name)
            throw new FormatException(L["ValueTooLong", L["ImportColumn:FullName"].Value,
                VBuildingConsts.MaxLengths.Name]);

        if (!existingKeys.Add(BuildKey(apartment.Id, fullName))) return null;

        var resident = new Resident(GuidGenerator.Create(), CurrentTenant.Id, apartment.Id,
            ExcelCellParser.Truncate(fullName, VBuildingConsts.MaxLengths.Name)!,
            ExcelCellParser.ParseResidentType(ExcelCellParser.Text(row, 7)))
        {
            Phone = ExcelCellParser.Truncate(
                ExcelCellParser.TextOrNull(row, 2), VBuildingConsts.MaxLengths.Phone),
            Email = ExcelCellParser.Truncate(
                ExcelCellParser.TextOrNull(row, 3), VBuildingConsts.MaxLengths.Email),
            IdentityNumber = ExcelCellParser.Truncate(
                ExcelCellParser.TextOrNull(row, 4), VBuildingConsts.MaxLengths.Phone),
            DateOfBirth = ExcelCellParser.ParseDate(row, 5),
            Gender = ExcelCellParser.ParseGender(ExcelCellParser.Text(row, 6)),
            RelationshipToOwner = ExcelCellParser.Truncate(
                ExcelCellParser.TextOrNull(row, 8), VBuildingConsts.MaxLengths.Code)
        };

        return resident.SetPrimaryContact(ExcelCellParser.ParseFlag(row, 9));
    }

    /// <summary>A later row overrides an earlier one so each apartment keeps a single primary contact.</summary>
    private static void RegisterPrimaryContact(Dictionary<Guid, Resident> primaryByApartment, Resident resident)
    {
        if (!resident.IsPrimaryContact) return;

        if (primaryByApartment.TryGetValue(resident.ApartmentId, out var previous))
            previous.SetPrimaryContact(false);

        primaryByApartment[resident.ApartmentId] = resident;
    }

    private async Task PersistResidentsAsync(
        List<Resident> newResidents,
        Dictionary<Guid, Resident> primaryByApartment,
        HashSet<Guid> touchedApartments,
        Dictionary<string, Apartment> apartments)
    {
        await ClearStoredPrimaryContactsAsync(primaryByApartment.Keys.ToList());

        if (newResidents.Count > 0)
            await _residentRepository.InsertManyAsync(newResidents, autoSave: true);

        await SyncApartmentStatusesAsync(touchedApartments, apartments);
    }

    /// <summary>Clears the primary-contact flag on residents already stored in the database.</summary>
    private async Task ClearStoredPrimaryContactsAsync(List<Guid> apartmentIds)
    {
        if (apartmentIds.Count == 0) return;

        var existingPrimaries = await _residentRepository.GetListAsync(r =>
            apartmentIds.Contains(r.ApartmentId) && r.IsPrimaryContact);

        existingPrimaries.ForEach(r => r.SetPrimaryContact(false));
        if (existingPrimaries.Count > 0)
            await _residentRepository.UpdateManyAsync(existingPrimaries, autoSave: true);
    }

    private async Task SyncApartmentStatusesAsync(HashSet<Guid> apartmentIds, Dictionary<string, Apartment> apartments)
    {
        if (apartmentIds.Count == 0) return;

        var actives = await _residentRepository.GetListAsync(r =>
            apartmentIds.Contains(r.ApartmentId) && r.IsActive);

        var changed = new List<Apartment>();
        foreach (var apartment in apartments.Values.Where(a => apartmentIds.Contains(a.Id)))
        {
            var residents = actives.Where(r => r.ApartmentId == apartment.Id).ToList();
            apartment.SyncStatus(residents.Count > 0, residents.Any(r => r.Type == ResidentType.Tenant));
            changed.Add(apartment);
        }

        await _apartmentRepository.UpdateManyAsync(changed, autoSave: true);
    }

    private static string BuildKey(Guid apartmentId, string fullName) =>
        $"{apartmentId}|{fullName.Trim().ToLowerInvariant()}";
}
