using Volo.Abp;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Billing;

public enum InvoiceStatus
{
    /// <summary>Created but not sent to the resident yet.</summary>
    Draft = 0,

    /// <summary>Sent, nothing paid yet.</summary>
    Issued = 1,

    /// <summary>Part of the amount has been collected.</summary>
    PartiallyPaid = 2,

    Paid = 3,

    /// <summary>Past the due date with an outstanding balance.</summary>
    Overdue = 4,

    Cancelled = 9
}

/// <summary>
/// One monthly bill for one apartment. Lines are stored as child entities, and the
/// paid amount is kept on the aggregate so lists never need to sum payments.
/// </summary>
public class Invoice : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid BuildingId { get; private set; }
    public Guid ApartmentId { get; private set; }

    public string Code { get; private set; }

    /// <summary>Billing period, e.g. 2026-08.</summary>
    public int PeriodYear { get; private set; }
    public int PeriodMonth { get; private set; }

    public DateTime IssueDate { get; set; }
    public DateTime DueDate { get; set; }

    public decimal TotalAmount { get; private set; }
    public decimal PaidAmount { get; private set; }
    public decimal Outstanding => TotalAmount - PaidAmount;

    public InvoiceStatus Status { get; private set; } = InvoiceStatus.Draft;
    public string? Note { get; set; }

    public ICollection<InvoiceItem> Items { get; private set; } = new List<InvoiceItem>();

    private Invoice()
    {
    }

    public Invoice(Guid id, Guid? tenantId, Guid buildingId, Guid apartmentId,
        string code, int periodYear, int periodMonth, DateTime issueDate, DateTime dueDate) : base(id)
    {
        TenantId = tenantId;
        BuildingId = buildingId;
        ApartmentId = apartmentId;
        PeriodYear = periodYear;
        PeriodMonth = periodMonth;
        IssueDate = issueDate;
        DueDate = dueDate;
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code);
    }

    public InvoiceItem AddItem(Guid id, Guid feeTypeId, string description, decimal quantity, decimal unitPrice)
    {
        // The line inherits the tenant of its invoice, otherwise ABP's multi-tenant
        // filter would hide it from every query.
        var item = new InvoiceItem(id, Id, feeTypeId, description, quantity, unitPrice)
        {
            TenantId = TenantId
        };
        Items.Add(item);
        RecalculateTotal();
        return item;
    }

    public void ClearItems()
    {
        Items.Clear();
        RecalculateTotal();
    }

    public void RecalculateTotal()
    {
        TotalAmount = Items.Sum(i => i.Amount);
        RefreshStatus();
    }

    /// <summary>Marks the invoice as sent to the resident; only a draft can be issued.</summary>
    public Invoice Issue()
    {
        if (Status == InvoiceStatus.Draft) Status = InvoiceStatus.Issued;
        RefreshStatus();
        return this;
    }

    public Invoice Cancel()
    {
        if (PaidAmount > 0)
            throw new BusinessException(VBuildingDomainErrorCodes.InvoiceAlreadyPaid);

        Status = InvoiceStatus.Cancelled;
        return this;
    }

    /// <summary>Adds to the collected amount. Payments themselves live in their own entity.</summary>
    public Invoice ApplyPayment(decimal amount)
    {
        if (Status == InvoiceStatus.Cancelled)
            throw new BusinessException(VBuildingDomainErrorCodes.InvoiceCancelled);

        if (amount <= 0 || amount > Outstanding)
            throw new BusinessException(VBuildingDomainErrorCodes.InvalidPaymentAmount);

        PaidAmount += amount;
        RefreshStatus();
        return this;
    }

    public Invoice RevertPayment(decimal amount)
    {
        PaidAmount = Math.Max(0, PaidAmount - amount);
        RefreshStatus();
        return this;
    }

    /// <summary>Status is derived: it always follows the amounts and the due date.</summary>
    public void RefreshStatus(DateTime? asOf = null)
    {
        if (Status is InvoiceStatus.Cancelled or InvoiceStatus.Draft) return;

        // A zero-value invoice has nothing to collect, so it is settled by definition.
        if (TotalAmount <= 0)
        {
            Status = InvoiceStatus.Paid;
            return;
        }

        var now = asOf ?? DateTime.UtcNow;

        Status = PaidAmount >= TotalAmount && TotalAmount > 0
            ? InvoiceStatus.Paid
            : now.Date > DueDate.Date
                ? InvoiceStatus.Overdue
                : PaidAmount > 0
                    ? InvoiceStatus.PartiallyPaid
                    : InvoiceStatus.Issued;
    }
}

/// <summary>A single line of an invoice; belongs to the Invoice aggregate.</summary>
public class InvoiceItem : Entity<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid InvoiceId { get; private set; }
    public Guid FeeTypeId { get; private set; }

    public string Description { get; private set; }
    public decimal Quantity { get; private set; }
    public decimal UnitPrice { get; private set; }
    public decimal Amount { get; private set; }

    private InvoiceItem()
    {
    }

    public InvoiceItem(Guid id, Guid invoiceId, Guid feeTypeId, string description,
        decimal quantity, decimal unitPrice) : base(id)
    {
        InvoiceId = invoiceId;
        FeeTypeId = feeTypeId;
        Description = Check.NotNullOrWhiteSpace(description, nameof(description), VBuildingConsts.MaxLengths.Name);
        Quantity = quantity;
        UnitPrice = unitPrice;
        Amount = Math.Round(quantity * unitPrice, 0, MidpointRounding.AwayFromZero);
    }
}
