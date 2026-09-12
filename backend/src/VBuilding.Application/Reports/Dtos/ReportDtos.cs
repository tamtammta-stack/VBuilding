namespace VBuilding.Reports.Dtos;

/// <summary>
/// Filter of the reports screen. Kept as a DTO on purpose: with two loose parameters
/// ABP would turn "buildingId" into a route segment instead of a query string value.
/// </summary>
public class ReportFilterDto
{
    public int? Year { get; set; }
    public Guid? BuildingId { get; set; }
}

/// <summary>One bar of the "revenue by month" chart.</summary>
public class MonthlyRevenueDto
{
    public int Year { get; set; }
    public int Month { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal CollectedAmount { get; set; }
    public decimal OutstandingAmount { get; set; }
}

/// <summary>One slice of the "revenue structure" doughnut.</summary>
public class RevenueByFeeTypeDto
{
    public Guid FeeTypeId { get; set; }
    public string FeeTypeName { get; set; } = default!;
    public decimal Amount { get; set; }
    public decimal Percentage { get; set; }
}

public class BuildingRevenueDto
{
    public Guid BuildingId { get; set; }
    public string BuildingName { get; set; } = default!;
    public decimal TotalAmount { get; set; }
    public decimal CollectedAmount { get; set; }
    public decimal OutstandingAmount { get; set; }
    public decimal CollectionRate { get; set; }
}

/// <summary>
/// How the building handled its cases over the period. The field names are the ones the reports
/// screen already reads, so replacing maintenance tickets with cases did not move the charts.
/// </summary>
public class CaseReportDto
{
    public int TotalCount { get; set; }

    /// <summary>Cases the work is finished on, whether or not a manager has closed them.</summary>
    public int CompletedCount { get; set; }

    /// <summary>Cases that missed their response commitment.</summary>
    public int OverdueCount { get; set; }

    /// <summary>Answered on or before the commitment, as a percentage of the cases answered at all.</summary>
    public decimal SlaComplianceRate { get; set; }

    /// <summary>Average hours from the report reaching us to the work being done.</summary>
    public double AverageResolutionHours { get; set; }
}

/// <summary>Everything the reports screen needs in a single round trip.</summary>
public class ReportOverviewDto
{
    public int Year { get; set; }
    public decimal TotalRevenue { get; set; }
    public decimal CollectedRevenue { get; set; }
    public decimal OutstandingRevenue { get; set; }
    public decimal CollectionRate { get; set; }

    public List<MonthlyRevenueDto> MonthlyRevenue { get; set; } = new();
    public List<RevenueByFeeTypeDto> RevenueByFeeType { get; set; } = new();
    public List<BuildingRevenueDto> TopBuildings { get; set; } = new();
    public CaseReportDto Cases { get; set; } = new();
}
