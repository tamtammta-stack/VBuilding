using VBuilding.Buildings;
using VBuilding.Residents;
using VBuilding.Vehicles;
using Volo.Abp;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;

namespace VBuilding.Billing;

/// <summary>
/// Builds the monthly invoices of a building and keeps invoice totals in step with payments.
/// Amounts are derived from the fee catalogue plus the apartment's area, residents and vehicles.
/// </summary>
public class InvoiceManager : DomainService
{
    private readonly IRepository<Invoice, Guid> _invoiceRepository;
    private readonly IRepository<FeeType, Guid> _feeTypeRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<Payment, Guid> _paymentRepository;

    public InvoiceManager(
        IRepository<Invoice, Guid> invoiceRepository,
        IRepository<FeeType, Guid> feeTypeRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        IRepository<Vehicle, Guid> vehicleRepository,
        IRepository<Payment, Guid> paymentRepository)
    {
        _invoiceRepository = invoiceRepository;
        _feeTypeRepository = feeTypeRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _vehicleRepository = vehicleRepository;
        _paymentRepository = paymentRepository;
    }

    /// <summary>
    /// Creates one invoice per apartment for the given period. Apartments that already
    /// have an invoice for that period are skipped, so the job can be re-run safely.
    /// </summary>
    public async Task<List<Invoice>> GenerateForPeriodAsync(
        Building building, int year, int month, DateTime issueDate, DateTime dueDate,
        IEnumerable<Guid>? feeTypeIds = null)
    {
        var feeTypes = (await _feeTypeRepository.GetListAsync(f => f.IsActive))
            .Where(f => feeTypeIds == null || feeTypeIds.Contains(f.Id))
            .OrderBy(f => f.Code)
            .ToList();

        if (feeTypes.Count == 0)
            throw new BusinessException(VBuildingDomainErrorCodes.NoActiveFeeType);

        var apartments = await _apartmentRepository.GetListAsync(a => a.BuildingId == building.Id);

        // Cancelled invoices do not count as billed, so a wrongly issued period can be redone.
        var alreadyBilled = (await _invoiceRepository.GetListAsync(i =>
                i.BuildingId == building.Id && i.PeriodYear == year && i.PeriodMonth == month &&
                i.Status != InvoiceStatus.Cancelled))
            .Select(i => i.ApartmentId)
            .ToHashSet();

        // Counting residents and vehicles once for the whole building avoids a query per apartment.
        var residentCounts = (await _residentRepository.GetListAsync(r => r.IsActive))
            .GroupBy(r => r.ApartmentId)
            .ToDictionary(g => g.Key, g => g.Count());

        var vehicleCounts = (await _vehicleRepository.GetListAsync(v => v.IsActive))
            .GroupBy(v => v.ApartmentId)
            .ToDictionary(g => g.Key, g => g.Count());

        var invoices = new List<Invoice>();

        foreach (var apartment in apartments.Where(a => !alreadyBilled.Contains(a.Id))
                     .OrderBy(a => a.Code))
        {
            var invoice = new Invoice(
                GuidGenerator.Create(), CurrentTenant.Id, building.Id, apartment.Id,
                BuildInvoiceCode(building.Code, apartment.Code, year, month),
                year, month, issueDate, dueDate);

            foreach (var feeType in feeTypes)
            {
                var quantity = ResolveQuantity(feeType, apartment,
                    residentCounts.GetValueOrDefault(apartment.Id),
                    vehicleCounts.GetValueOrDefault(apartment.Id));

                if (quantity <= 0) continue;

                invoice.AddItem(GuidGenerator.Create(), feeType.Id, feeType.Name, quantity, feeType.UnitPrice);
            }

            // An apartment with no billable line (no residents, no vehicles) is not invoiced at all.
            if (invoice.Items.Count == 0) continue;

            invoice.Issue();
            invoices.Add(invoice);
        }

        if (invoices.Count > 0)
            await _invoiceRepository.InsertManyAsync(invoices, autoSave: true);

        return invoices;
    }

    /// <summary>Records money received and moves the invoice to its new status.</summary>
    public async Task<Payment> AddPaymentAsync(Invoice invoice, decimal amount, DateTime paidAt,
        PaymentMethod method, string? reference = null, string? note = null)
    {
        invoice.ApplyPayment(amount);

        var payment = new Payment(GuidGenerator.Create(), CurrentTenant.Id, invoice.Id, amount, paidAt, method)
        {
            Reference = reference,
            Note = note
        };

        await _paymentRepository.InsertAsync(payment, autoSave: true);
        await _invoiceRepository.UpdateAsync(invoice, autoSave: true);

        return payment;
    }

    /// <summary>Undoes a payment, for example when a bank transfer is reversed.</summary>
    public async Task RemovePaymentAsync(Invoice invoice, Payment payment)
    {
        invoice.RevertPayment(payment.Amount);

        await _paymentRepository.DeleteAsync(payment, autoSave: true);
        await _invoiceRepository.UpdateAsync(invoice, autoSave: true);
    }

    /// <summary>Flags invoices whose due date has passed; typically run by a scheduled job.</summary>
    public async Task<int> RefreshOverdueAsync()
    {
        var candidates = await _invoiceRepository.GetListAsync(i =>
            (i.Status == InvoiceStatus.Issued || i.Status == InvoiceStatus.PartiallyPaid) &&
            i.DueDate < DateTime.UtcNow);

        candidates.ForEach(invoice => invoice.RefreshStatus());

        if (candidates.Count > 0)
            await _invoiceRepository.UpdateManyAsync(candidates, autoSave: true);

        return candidates.Count;
    }

    private static decimal ResolveQuantity(FeeType feeType, Apartment apartment,
        int residentCount, int vehicleCount) => feeType.Calculation switch
        {
            FeeCalculation.PerSquareMeter => apartment.Area,
            FeeCalculation.PerVehicle => vehicleCount,
            FeeCalculation.PerResident => residentCount,
            _ => 1
        };

    private static string BuildInvoiceCode(string buildingCode, string apartmentCode, int year, int month) =>
        $"{buildingCode}-{apartmentCode}-{year:0000}{month:00}".ToUpperInvariant();
}
