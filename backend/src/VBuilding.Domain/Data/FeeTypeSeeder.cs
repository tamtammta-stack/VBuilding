using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Billing;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Data;

/// <summary>
/// Creates the fee catalogue a new workspace starts from. Runs before the demo building,
/// because seeding that building also issues its invoices.
/// </summary>
public class FeeTypeSeeder : ITransientDependency
{
    private static readonly (string Code, string Name, FeeCalculation Calculation, decimal UnitPrice, string Unit)[]
        FeeTypeDefinitions =
        {
            ("MGMT", "Phí quản lý", FeeCalculation.PerSquareMeter, 12_000, "VND/m²"),
            ("PARK", "Phí gửi xe", FeeCalculation.PerVehicle, 1_200_000, "VND/xe"),
            ("WATER", "Phí nước", FeeCalculation.PerResident, 90_000, "VND/người"),
            ("SERVICE", "Phí tiện ích chung", FeeCalculation.Fixed, 50_000, "VND")
        };

    private readonly IRepository<FeeType, Guid> _feeTypeRepository;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;

    public ILogger<FeeTypeSeeder> Logger { get; set; }

    public FeeTypeSeeder(
        IRepository<FeeType, Guid> feeTypeRepository,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant)
    {
        _feeTypeRepository = feeTypeRepository;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
        Logger = NullLogger<FeeTypeSeeder>.Instance;
    }

    public async Task SeedAsync()
    {
        if (await _feeTypeRepository.AnyAsync()) return;

        var feeTypes = FeeTypeDefinitions
            .Select(definition => new FeeType(_guidGenerator.Create(), _currentTenant.Id,
                definition.Code, definition.Name, definition.Calculation, definition.UnitPrice)
            {
                Unit = definition.Unit
            })
            .ToList();

        await _feeTypeRepository.InsertManyAsync(feeTypes, autoSave: true);
        Logger.LogInformation("Created {Count} fee types", feeTypes.Count);
    }
}
