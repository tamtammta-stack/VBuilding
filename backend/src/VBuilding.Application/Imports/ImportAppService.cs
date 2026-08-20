using ClosedXML.Excel;
using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings;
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
    /// <summary>Column keys of the apartment template, resolved through the localization resource.</summary>
    private static readonly string[] ApartmentColumnKeys =
    {
        "ImportColumn:FloorLevel", "ImportColumn:ApartmentCode", "ImportColumn:Area",
        "ImportColumn:BedroomCount", "ImportColumn:ApartmentStatus"
    };

    /// <summary>Column keys of the resident template, resolved through the localization resource.</summary>
    private static readonly string[] ResidentColumnKeys =
    {
        "ImportColumn:ApartmentCode", "ImportColumn:FullName", "ImportColumn:Phone", "ImportColumn:Email",
        "ImportColumn:IdentityNumber", "ImportColumn:DateOfBirth", "ImportColumn:Gender",
        "ImportColumn:ResidentType", "ImportColumn:RelationshipToOwner", "ImportColumn:IsPrimaryContact"
    };

    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;

    public ImportAppService(
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository)
    {
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
    }

    /// <summary>
    /// Templates are generated in the culture of the current request, so a Vietnamese user
    /// downloads a Vietnamese sheet and an English user an English one.
    /// </summary>
    public byte[] BuildApartmentTemplate() => BuildTemplate(
        L["ImportSheet:Apartments"],
        ApartmentColumnKeys.Select(key => L[key].Value).ToArray(),
        new[]
        {
            new object[] { 1, "A01.01", 75.5, 2, L["ApartmentStatus:Occupied"].Value },
            new object[] { 1, "A01.02", 68.0, 2, L["ApartmentStatus:Vacant"].Value }
        });

    public byte[] BuildResidentTemplate() => BuildTemplate(
        L["ImportSheet:Residents"],
        ResidentColumnKeys.Select(key => L[key].Value).ToArray(),
        new[]
        {
            new object[] { "A01.01", "Nguyen Van A", "0901234567", "a@example.com", "079xxxxxxxxx",
                           "01/01/1990", L["Gender:Male"].Value, L["ResidentType:Owner"].Value, "", "x" },
            new object[] { "A01.01", "Tran Thi B", "0907654321", "", "",
                           "05/06/1992", L["Gender:Female"].Value, L["ResidentType:FamilyMember"].Value, "", "" }
        });

    public async Task<ImportResultDto> ImportApartmentsAsync(Guid buildingId, Stream file)
    {
        var building = await _buildingRepository.GetAsync(buildingId);

        var floors = (await _floorRepository.GetListAsync(f => f.BuildingId == buildingId))
            .ToDictionary(f => f.Level, f => f);
        var existingCodes = (await _apartmentRepository.GetListAsync(a => a.BuildingId == buildingId))
            .Select(a => a.Code).ToHashSet(StringComparer.OrdinalIgnoreCase);

        var result = new ImportResultDto();
        var newApartments = new List<Apartment>();

        foreach (var (row, index) in ReadRows(file))
        {
            result.TotalRows++;
            try
            {
                var level = ParseInt(row, 0) ?? throw new FormatException(L["MissingFloorLevel"]);
                var code = Text(row, 1).ToUpperInvariant();
                if (code.IsNullOrWhiteSpace()) throw new FormatException(L["MissingApartmentCode"]);

                if (!existingCodes.Add(code))
                {
                    result.SkippedCount++;
                    continue;
                }

                if (!floors.TryGetValue(level, out var floor))
                {
                    floor = new Floor(GuidGenerator.Create(), CurrentTenant.Id, building.Id, L["DefaultFloorName", level], level);
                    await _floorRepository.InsertAsync(floor, autoSave: true);
                    floors[level] = floor;
                }

                newApartments.Add(new Apartment(GuidGenerator.Create(), CurrentTenant.Id, building.Id, floor.Id,
                    code, ParseDecimal(row, 2) ?? 0, ParseInt(row, 3) ?? 0, ParseStatus(Text(row, 4))));

                result.SuccessCount++;
            }
            catch (Exception ex)
            {
                result.Errors.Add(new ImportRowErrorDto(index, ex.Message));
            }
        }

        if (newApartments.Count > 0)
            await _apartmentRepository.InsertManyAsync(newApartments, autoSave: true);

        building.NumberOfFloors = await _floorRepository.CountAsync(f => f.BuildingId == buildingId);
        await _buildingRepository.UpdateAsync(building, autoSave: true);

        return result;
    }

    public async Task<ImportResultDto> ImportResidentsAsync(Guid buildingId, Stream file)
    {
        var building = await _buildingRepository.GetAsync(buildingId);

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

        foreach (var (row, index) in ReadRows(file))
        {
            result.TotalRows++;
            try
            {
                var code = Text(row, 0).ToUpperInvariant();
                if (!apartments.TryGetValue(code, out var apartment))
                    throw new KeyNotFoundException(L["ApartmentNotFoundInBuilding", code]);

                var fullName = Text(row, 1);
                if (fullName.IsNullOrWhiteSpace()) throw new FormatException(L["MissingFullName"]);

                if (!existingKeys.Add(BuildKey(apartment.Id, fullName)))
                {
                    result.SkippedCount++;
                    continue;
                }

                var type = ParseResidentType(Text(row, 7));
                var isPrimary = Text(row, 9).Equals("x", StringComparison.OrdinalIgnoreCase);

                var resident = new Resident(GuidGenerator.Create(), CurrentTenant.Id, apartment.Id, fullName, type)
                {
                    Phone = TextOrNull(row, 2),
                    Email = TextOrNull(row, 3),
                    IdentityNumber = TextOrNull(row, 4),
                    DateOfBirth = ParseDate(row, 5),
                    Gender = ParseGender(Text(row, 6)),
                    RelationshipToOwner = TextOrNull(row, 8)
                };
                resident.SetPrimaryContact(isPrimary);
                newResidents.Add(resident);

                if (isPrimary)
                {
                    // A later row overrides an earlier one so each apartment keeps a single primary contact.
                    if (primaryByApartment.TryGetValue(apartment.Id, out var previous))
                        previous.SetPrimaryContact(false);
                    primaryByApartment[apartment.Id] = resident;
                }

                touchedApartments.Add(apartment.Id);
                result.SuccessCount++;
            }
            catch (Exception ex)
            {
                result.Errors.Add(new ImportRowErrorDto(index, ex.Message));
            }
        }

        // Clear the primary-contact flag on residents already stored in the database.
        if (primaryByApartment.Count > 0)
        {
            var ids = primaryByApartment.Keys.ToList();
            var existingPrimaries = await _residentRepository.GetListAsync(r =>
                ids.Contains(r.ApartmentId) && r.IsPrimaryContact);

            existingPrimaries.ForEach(r => r.SetPrimaryContact(false));
            if (existingPrimaries.Count > 0)
                await _residentRepository.UpdateManyAsync(existingPrimaries, autoSave: true);
        }

        if (newResidents.Count > 0)
            await _residentRepository.InsertManyAsync(newResidents, autoSave: true);

        await SyncApartmentStatusesAsync(touchedApartments, apartments);

        return result;
    }

    // ---------------- helpers ----------------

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

    private static byte[] BuildTemplate(string sheetName, string[] columns, IEnumerable<object[]> samples)
    {
        using var workbook = new XLWorkbook();
        var sheet = workbook.Worksheets.Add(sheetName);

        for (var i = 0; i < columns.Length; i++)
        {
            var cell = sheet.Cell(1, i + 1);
            cell.Value = columns[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.LightGray;
        }

        var rowIndex = 2;
        foreach (var sample in samples)
        {
            for (var i = 0; i < sample.Length; i++)
                sheet.Cell(rowIndex, i + 1).Value = XLCellValue.FromObject(sample[i]);
            rowIndex++;
        }

        sheet.Columns().AdjustToContents();
        sheet.SheetView.FreezeRows(1);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    /// <summary>
    /// Reads from row 2 (skipping the header) and keeps the real row number for error reporting.
    /// Returns worksheet IXLRow values so column indexes are always counted from column A.
    /// </summary>
    private static IEnumerable<(IXLRow Row, int Index)> ReadRows(Stream file)
    {
        using var workbook = new XLWorkbook(file);
        var sheet = workbook.Worksheets.First();
        var range = sheet.RangeUsed();
        if (range is null) yield break;

        var lastRow = range.RangeAddress.LastAddress.RowNumber;
        for (var rowNumber = 2; rowNumber <= lastRow; rowNumber++)
        {
            var row = sheet.Row(rowNumber);
            if (row.IsEmpty()) continue;
            yield return (row, rowNumber);
        }
    }

    private static string Text(IXLRow row, int column) => row.Cell(column + 1).GetString().Trim();

    private static string? TextOrNull(IXLRow row, int column)
    {
        var text = Text(row, column);
        return text.IsNullOrWhiteSpace() ? null : text;
    }

    private static int? ParseInt(IXLRow row, int column) =>
        int.TryParse(Text(row, column), out var value) ? value : null;

    private static decimal? ParseDecimal(IXLRow row, int column)
    {
        var text = Text(row, column).Replace(",", ".");
        return decimal.TryParse(text, System.Globalization.NumberStyles.Any,
            System.Globalization.CultureInfo.InvariantCulture, out var value) ? value : null;
    }

    private static DateTime? ParseDate(IXLRow row, int column)
    {
        var cell = row.Cell(column + 1);
        if (cell.DataType == XLDataType.DateTime && cell.TryGetValue<DateTime>(out var dt)) return dt;

        var text = cell.GetString().Trim();
        if (text.IsNullOrEmpty()) return null;

        string[] formats = { "dd/MM/yyyy", "d/M/yyyy", "yyyy-MM-dd", "dd-MM-yyyy" };
        return DateTime.TryParseExact(text, formats, System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.None, out var parsed) ? parsed : null;
    }

    /// <summary>Accepts both Vietnamese and English labels so a sheet filled in either language works.</summary>
    private static ApartmentStatus ParseStatus(string text) => text.ToLowerInvariant() switch
    {
        "trống" or "trong" or "vacant" => ApartmentStatus.Vacant,
        "cho thuê" or "cho thue" or "renting" or "rented out" => ApartmentStatus.Renting,
        "sửa chữa" or "sua chua" or "under repair" or "underrepair" => ApartmentStatus.UnderRepair,
        _ => ApartmentStatus.Occupied
    };

    private static Gender ParseGender(string text) => text.ToLowerInvariant() switch
    {
        "nam" or "male" or "m" => Gender.Male,
        "nữ" or "nu" or "female" or "f" => Gender.Female,
        _ => Gender.Unknown
    };

    private static ResidentType ParseResidentType(string text) => text.ToLowerInvariant() switch
    {
        "người thuê" or "nguoi thue" or "tenant" => ResidentType.Tenant,
        "thành viên" or "thanh vien" or "member" or "family member" => ResidentType.FamilyMember,
        "ủy quyền" or "uy quyen" or "authorized" or "authorized person" => ResidentType.Authorized,
        _ => ResidentType.Owner
    };
}
