using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Billing;

public enum PaymentMethod
{
    Cash = 0,
    BankTransfer = 1,

    /// <summary>VietQR or any other QR based transfer.</summary>
    QrCode = 2,
    Card = 3,
    Other = 9
}

/// <summary>Money actually received against an invoice.</summary>
public class Payment : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid InvoiceId { get; private set; }

    public decimal Amount { get; private set; }
    public DateTime PaidAt { get; set; }
    public PaymentMethod Method { get; set; } = PaymentMethod.Cash;

    /// <summary>Bank reference or receipt number, used when reconciling.</summary>
    public string? Reference { get; set; }
    public string? Note { get; set; }

    private Payment()
    {
    }

    public Payment(Guid id, Guid? tenantId, Guid invoiceId, decimal amount,
        DateTime paidAt, PaymentMethod method) : base(id)
    {
        TenantId = tenantId;
        InvoiceId = invoiceId;
        Amount = amount;
        PaidAt = paidAt;
        Method = method;
    }
}
