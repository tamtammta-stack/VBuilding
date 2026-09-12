using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Billing;
using VBuilding.Buildings;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Data;

/// <summary>
/// Six months of invoices so the charts and collection rates have something to show.
/// Older periods are settled, the two most recent ones are only partly collected.
/// </summary>
public class DemoBillingSeeder : ITransientDependency
{
    /// <summary>How far the demo history reaches back, counted in periods including the current one.</summary>
    private const int DemoPeriodCount = 6;

    private readonly IRepository<FeeType, Guid> _feeTypeRepository;
    private readonly IRepository<Invoice, Guid> _invoiceRepository;
    private readonly IRepository<Payment, Guid> _paymentRepository;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;

    public ILogger<DemoBillingSeeder> Logger { get; set; }

    public DemoBillingSeeder(
        IRepository<FeeType, Guid> feeTypeRepository,
        IRepository<Invoice, Guid> invoiceRepository,
        IRepository<Payment, Guid> paymentRepository,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant)
    {
        _feeTypeRepository = feeTypeRepository;
        _invoiceRepository = invoiceRepository;
        _paymentRepository = paymentRepository;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
        Logger = NullLogger<DemoBillingSeeder>.Instance;
    }

    public async Task SeedAsync(Building building, List<Apartment> apartments)
    {
        if (await _invoiceRepository.AnyAsync()) return;

        var feeTypes = await _feeTypeRepository.GetListAsync();
        if (feeTypes.Count == 0) return;

        var invoices = new List<Invoice>();
        var payments = new List<Payment>();
        var today = DateTime.UtcNow;

        for (var offset = DemoPeriodCount - 1; offset >= 0; offset--)
        {
            var period = new DateTime(today.Year, today.Month, 1).AddMonths(-offset);

            foreach (var (apartment, index) in apartments.Select((a, i) => (a, i)))
            {
                var invoice = BuildInvoice(building, apartment, index, feeTypes, period);
                CollectDemoPayment(invoice, payments, offset, index, period, today);

                invoice.RefreshStatus(today);
                invoices.Add(invoice);
            }
        }

        await _invoiceRepository.InsertManyAsync(invoices, autoSave: true);
        await _paymentRepository.InsertManyAsync(payments, autoSave: true);
        Logger.LogInformation("Created {Count} demo invoices", invoices.Count);
    }

    // ---------------- helpers ----------------

    /// <summary>The invoice is issued on the first day of the period, exactly as GenerateAsync does.</summary>
    private Invoice BuildInvoice(Building building, Apartment apartment, int index,
        List<FeeType> feeTypes, DateTime period)
    {
        var invoice = new Invoice(_guidGenerator.Create(), _currentTenant.Id, building.Id, apartment.Id,
            $"{building.Code}-{apartment.Code}-{period:yyyyMM}", period.Year, period.Month,
            period, DueDateOf(period));

        foreach (var feeType in feeTypes)
        {
            var quantity = DemoQuantity(feeType.Calculation, apartment, index);
            if (quantity <= 0) continue;

            invoice.AddItem(_guidGenerator.Create(), feeType.Id, feeType.Name, quantity, feeType.UnitPrice);
        }

        invoice.Issue();
        return invoice;
    }

    /// <summary>Varies the billed amounts across apartments so the demo charts are not flat.</summary>
    private static decimal DemoQuantity(FeeCalculation calculation, Apartment apartment, int index) =>
        calculation switch
        {
            FeeCalculation.PerSquareMeter => apartment.Area,
            FeeCalculation.PerVehicle => index % 3 == 0 ? 1 : 0,
            FeeCalculation.PerResident => index % 4 == 0 ? 3 : 2,
            _ => 1
        };

    private void CollectDemoPayment(Invoice invoice, List<Payment> payments, int offset, int index,
        DateTime period, DateTime today)
    {
        // Everything older than two months is paid; recent periods are mixed.
        var isSettled = offset >= 2 || (offset == 1 && index % 4 != 0) || (offset == 0 && index % 3 == 0);

        if (isSettled)
        {
            invoice.ApplyPayment(invoice.TotalAmount);
            payments.Add(new Payment(_guidGenerator.Create(), _currentTenant.Id, invoice.Id,
                invoice.TotalAmount, DueDateOf(period).AddDays(-3), PaymentMethod.BankTransfer)
            {
                Reference = $"FT{period:yyMM}{index:00}"
            });
        }
        else if (offset == 0 && index % 5 == 0)
        {
            var half = Math.Round(invoice.TotalAmount / 2, 0);
            invoice.ApplyPayment(half);
            payments.Add(new Payment(_guidGenerator.Create(), _currentTenant.Id, invoice.Id,
                half, today.AddDays(-2), PaymentMethod.QrCode));
        }
    }

    private static DateTime DueDateOf(DateTime period) =>
        period.AddDays(VBuildingConsts.Billing.DefaultDueDays);
}
