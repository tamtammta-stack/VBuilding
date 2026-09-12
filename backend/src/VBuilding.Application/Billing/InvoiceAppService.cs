using Microsoft.AspNetCore.Authorization;
using VBuilding.Billing.Dtos;
using VBuilding.Buildings;
using VBuilding.Permissions;
using VBuilding.Residents;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Billing;

/// <summary>Monthly invoices: listing, generation for a period and payment collection.</summary>
[Authorize(VBuildingPermissions.Invoices.Default)]
public class InvoiceAppService : VBuildingAppService
{
    private readonly IRepository<Invoice, Guid> _invoiceRepository;
    private readonly IRepository<InvoiceItem, Guid> _invoiceItemRepository;
    private readonly IRepository<Payment, Guid> _paymentRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly InvoiceManager _invoiceManager;
    private readonly ResidentScopeProvider _residentScope;

    public InvoiceAppService(
        IRepository<Invoice, Guid> invoiceRepository,
        IRepository<InvoiceItem, Guid> invoiceItemRepository,
        IRepository<Payment, Guid> paymentRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        InvoiceManager invoiceManager,
        ResidentScopeProvider residentScope)
    {
        _invoiceRepository = invoiceRepository;
        _invoiceItemRepository = invoiceItemRepository;
        _paymentRepository = paymentRepository;
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _invoiceManager = invoiceManager;
        _residentScope = residentScope;
    }

    public async Task<PagedResultDto<InvoiceDto>> GetListAsync(GetInvoiceListDto input)
    {
        var query = await BuildQueryAsync(input);

        var totalCount = await AsyncExecuter.CountAsync(query);
        var items = await AsyncExecuter.ToListAsync(
            query.OrderByDescending(x => x.PeriodYear)
                .ThenByDescending(x => x.PeriodMonth)
                .ThenBy(x => x.ApartmentCode)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount));

        return new PagedResultDto<InvoiceDto>(totalCount, items);
    }

    /// <summary>Aggregates for the stat cards; respects the same filters as the list.</summary>
    public async Task<InvoiceSummaryDto> GetSummaryAsync(GetInvoiceListDto input)
    {
        var query = await BuildQueryAsync(input);

        // Cancelled invoices are not money owed, so they must not distort the totals.
        var rows = (await AsyncExecuter.ToListAsync(query))
            .Where(x => x.Status != InvoiceStatus.Cancelled)
            .ToList();

        return new InvoiceSummaryDto
        {
            InvoiceCount = rows.Count,
            TotalAmount = rows.Sum(x => x.TotalAmount),
            CollectedAmount = rows.Sum(x => x.PaidAmount),
            OutstandingAmount = rows.Sum(x => x.Outstanding),
            PaidCount = rows.Count(x => x.Status == InvoiceStatus.Paid),
            OverdueCount = rows.Count(x => x.Status == InvoiceStatus.Overdue)
        };
    }

    public async Task<InvoiceDetailDto> GetAsync(Guid id)
    {
        var summary = await AsyncExecuter.FirstOrDefaultAsync(
                          (await BuildQueryAsync(new GetInvoiceListDto())).Where(x => x.Id == id))
                      ?? throw new EntityNotFoundException(typeof(Invoice), id);

        var detail = ObjectMapper.Map<InvoiceDto, InvoiceDetailDto>(summary);

        var items = await _invoiceItemRepository.GetListAsync(i => i.InvoiceId == id);
        detail.Items = items.Select(i => new InvoiceItemDto
        {
            Id = i.Id,
            FeeTypeId = i.FeeTypeId,
            Description = i.Description,
            Quantity = i.Quantity,
            UnitPrice = i.UnitPrice,
            Amount = i.Amount
        }).ToList();

        var payments = await _paymentRepository.GetListAsync(p => p.InvoiceId == id);
        detail.Payments = payments.OrderByDescending(p => p.PaidAt).Select(p => new PaymentDto
        {
            Id = p.Id,
            Amount = p.Amount,
            PaidAt = p.PaidAt,
            Method = p.Method,
            Reference = p.Reference,
            Note = p.Note
        }).ToList();

        return detail;
    }

    /// <summary>Creates the invoices of one period for a whole building.</summary>
    [Authorize(VBuildingPermissions.Invoices.Generate)]
    public async Task<GenerateInvoicesResultDto> GenerateAsync(GenerateInvoicesDto input)
    {
        var building = await _buildingRepository.GetAsync(input.BuildingId);

        var issueDate = input.IssueDate ?? new DateTime(input.PeriodYear, input.PeriodMonth, 1);
        var dueDate = input.DueDate ?? issueDate.AddDays(VBuildingConsts.Billing.DefaultDueDays);

        var apartmentCount = await _apartmentRepository.CountAsync(a => a.BuildingId == building.Id);

        var created = await _invoiceManager.GenerateForPeriodAsync(
            building, input.PeriodYear, input.PeriodMonth, issueDate, dueDate,
            input.FeeTypeIds.Count > 0 ? input.FeeTypeIds : null);

        return new GenerateInvoicesResultDto
        {
            CreatedCount = created.Count,
            SkippedCount = apartmentCount - created.Count,
            TotalAmount = created.Sum(i => i.TotalAmount)
        };
    }

    [Authorize(VBuildingPermissions.Invoices.Collect)]
    public async Task<InvoiceDetailDto> RecordPaymentAsync(Guid id, RecordPaymentDto input)
    {
        var invoice = await _invoiceRepository.GetAsync(id);

        await _invoiceManager.AddPaymentAsync(invoice, input.Amount, input.PaidAt ?? DateTime.UtcNow,
            input.Method, input.Reference, input.Note);

        return await GetAsync(id);
    }

    [Authorize(VBuildingPermissions.Invoices.Collect)]
    public async Task<InvoiceDetailDto> DeletePaymentAsync(Guid id, Guid paymentId)
    {
        var invoice = await _invoiceRepository.GetAsync(id);
        var payment = await _paymentRepository.GetAsync(paymentId);

        // Guard against reverting a payment that belongs to a different invoice,
        // which would corrupt the paid amount of both.
        if (payment.InvoiceId != invoice.Id)
            throw new EntityNotFoundException(typeof(Payment), paymentId);

        await _invoiceManager.RemovePaymentAsync(invoice, payment);
        return await GetAsync(id);
    }

    [Authorize(VBuildingPermissions.Invoices.Edit)]
    public async Task<InvoiceDetailDto> CancelAsync(Guid id)
    {
        var invoice = await _invoiceRepository.GetAsync(id);
        invoice.Cancel();

        await _invoiceRepository.UpdateAsync(invoice, autoSave: true);
        return await GetAsync(id);
    }

    [Authorize(VBuildingPermissions.Invoices.Delete)]
    public async Task DeleteAsync(Guid id) => await _invoiceRepository.DeleteAsync(id);

    /// <summary>Re-evaluates due dates; handy to call before opening the fees screen.</summary>
    [Authorize(VBuildingPermissions.Invoices.Edit)]
    public async Task<int> RefreshOverdueAsync() => await _invoiceManager.RefreshOverdueAsync();

    // ---------------- helpers ----------------

    private async Task<IQueryable<InvoiceDto>> BuildQueryAsync(GetInvoiceListDto input)
    {
        var invoices = await _invoiceRepository.GetQueryableAsync();
        var buildings = await _buildingRepository.GetQueryableAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();
        var residents = await _residentRepository.GetQueryableAsync();

        if (input.BuildingId is { } buildingId) invoices = invoices.Where(i => i.BuildingId == buildingId);
        if (input.ApartmentId is { } apartmentId) invoices = invoices.Where(i => i.ApartmentId == apartmentId);
        if (input.PeriodYear is { } year) invoices = invoices.Where(i => i.PeriodYear == year);
        if (input.PeriodMonth is { } month) invoices = invoices.Where(i => i.PeriodMonth == month);

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            invoices = invoices.Where(i =>
                i.Code.Contains(filter) ||
                apartments.Any(a => a.Id == i.ApartmentId && a.Code.Contains(filter)));
        }

        // A resident may only see the invoices of the apartment they live in.
        // Anyone allowed to edit or collect is staff and sees the whole tenant.
        if (!await _residentScope.IsStaffAsync(
                VBuildingPermissions.Invoices.Edit, VBuildingPermissions.Invoices.Collect))
        {
            var callerApartmentIds = await _residentScope.GetCallerApartmentIdsAsync();
            invoices = invoices.Where(i => callerApartmentIds.Contains(i.ApartmentId));
        }

        // Overdue is a function of the due date, so it is derived on read instead of
        // relying on a background job having run.
        var today = DateTime.UtcNow.Date;

        var query = from invoice in invoices
                    join building in buildings on invoice.BuildingId equals building.Id
                    join apartment in apartments on invoice.ApartmentId equals apartment.Id
                    select new InvoiceDto
                    {
                        Id = invoice.Id,
                        Code = invoice.Code,
                        BuildingId = building.Id,
                        BuildingName = building.Name,
                        ApartmentId = apartment.Id,
                        ApartmentCode = apartment.Code,
                        ResidentName = residents
                            .Where(r => r.ApartmentId == apartment.Id && r.IsPrimaryContact)
                            .Select(r => r.FullName).FirstOrDefault(),
                        PeriodYear = invoice.PeriodYear,
                        PeriodMonth = invoice.PeriodMonth,
                        IssueDate = invoice.IssueDate,
                        DueDate = invoice.DueDate,
                        TotalAmount = invoice.TotalAmount,
                        PaidAmount = invoice.PaidAmount,
                        Outstanding = invoice.TotalAmount - invoice.PaidAmount,
                        Status =
                            (invoice.Status == InvoiceStatus.Issued ||
                             invoice.Status == InvoiceStatus.PartiallyPaid) && invoice.DueDate < today
                                ? InvoiceStatus.Overdue
                                : invoice.Status,
                        Note = invoice.Note
                    };

        // The status filter runs on the projection so it matches the derived value.
        if (input.Status is { } status) query = query.Where(x => x.Status == status);

        return query;
    }
}
