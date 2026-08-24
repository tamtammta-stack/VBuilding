using System.ComponentModel.DataAnnotations;
using VBuilding.Billing;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Billing.Dtos;

public class InvoiceDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public Guid BuildingId { get; set; }
    public string BuildingName { get; set; } = default!;
    public Guid ApartmentId { get; set; }
    public string ApartmentCode { get; set; } = default!;

    /// <summary>Primary contact of the apartment, shown as the payer.</summary>
    public string? ResidentName { get; set; }

    public int PeriodYear { get; set; }
    public int PeriodMonth { get; set; }
    public DateTime IssueDate { get; set; }
    public DateTime DueDate { get; set; }

    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal Outstanding { get; set; }
    public InvoiceStatus Status { get; set; }
    public string? Note { get; set; }
}

public class InvoiceItemDto : EntityDto<Guid>
{
    public Guid FeeTypeId { get; set; }
    public string Description { get; set; } = default!;
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Amount { get; set; }
}

public class PaymentDto : EntityDto<Guid>
{
    public decimal Amount { get; set; }
    public DateTime PaidAt { get; set; }
    public PaymentMethod Method { get; set; }
    public string? Reference { get; set; }
    public string? Note { get; set; }
}

public class InvoiceDetailDto : InvoiceDto
{
    public List<InvoiceItemDto> Items { get; set; } = new();
    public List<PaymentDto> Payments { get; set; } = new();
}

public class GetInvoiceListDto : PagedAndSortedResultRequestDto
{
    public Guid? BuildingId { get; set; }
    public Guid? ApartmentId { get; set; }
    public int? PeriodYear { get; set; }
    public int? PeriodMonth { get; set; }
    public InvoiceStatus? Status { get; set; }

    /// <summary>Search by invoice code or apartment code.</summary>
    public string? Filter { get; set; }
}

/// <summary>Totals behind the stat cards on the fees screen.</summary>
public class InvoiceSummaryDto
{
    public int InvoiceCount { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal CollectedAmount { get; set; }
    public decimal OutstandingAmount { get; set; }
    public int PaidCount { get; set; }
    public int OverdueCount { get; set; }

    /// <summary>Collected / total, as a percentage.</summary>
    public decimal CollectionRate => TotalAmount == 0 ? 0 : Math.Round(CollectedAmount / TotalAmount * 100, 2);
}

public class GenerateInvoicesDto
{
    [Required] public Guid BuildingId { get; set; }
    [Range(2000, 2100)] public int PeriodYear { get; set; }
    [Range(1, 12)] public int PeriodMonth { get; set; }

    public DateTime? IssueDate { get; set; }
    public DateTime? DueDate { get; set; }

    /// <summary>Empty means every active fee type.</summary>
    public List<Guid> FeeTypeIds { get; set; } = new();
}

public class GenerateInvoicesResultDto
{
    public int CreatedCount { get; set; }
    public int SkippedCount { get; set; }
    public decimal TotalAmount { get; set; }
}

public class RecordPaymentDto
{
    [Range(1, 999_999_999_999)] public decimal Amount { get; set; }
    public DateTime? PaidAt { get; set; }
    public PaymentMethod Method { get; set; } = PaymentMethod.BankTransfer;

    [StringLength(VBuildingConsts.MaxLengths.Code)] public string? Reference { get; set; }
    [StringLength(VBuildingConsts.MaxLengths.Note)] public string? Note { get; set; }
}
