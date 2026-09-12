using System.ComponentModel.DataAnnotations;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Invitations.Dtos;

public class InvitationDto : EntityDto<Guid>
{
    public string Email { get; set; } = string.Empty;
    public List<string> RoleNames { get; set; } = new();
    public Guid? BuildingId { get; set; }
    public string? BuildingName { get; set; }

    public InvitationStatus Status { get; set; }

    /// <summary>True when the row is still pending but the link has already timed out.</summary>
    public bool IsExpired { get; set; }

    public DateTime ExpiresAt { get; set; }
    public DateTime LastSentAt { get; set; }
    public int SendCount { get; set; }
    public DateTime CreationTime { get; set; }
    public string? InvitedBy { get; set; }
}

public class GetInvitationListInput : PagedAndSortedResultRequestDto
{
    public string? Filter { get; set; }
    public InvitationStatus? Status { get; set; }
}

public class CreateInvitationsDto
{
    /// <summary>
    /// Raw text from the invite box. Addresses may be separated by commas, semicolons,
    /// spaces or line breaks; the server does the splitting so the client stays simple.
    /// </summary>
    [Required]
    public string Emails { get; set; } = string.Empty;

    public List<string> RoleNames { get; set; } = new();

    public Guid? BuildingId { get; set; }

    /// <summary>Optional cut-off date for the link. Falls back to the configured validity window.</summary>
    public DateTime? ExpiresAt { get; set; }
}

/// <summary>Per-address outcome so the UI can show which invites went out and which did not.</summary>
public class InvitationResultDto
{
    public List<string> Sent { get; set; } = new();
    public List<InvitationFailureDto> Failed { get; set; } = new();
}

public class InvitationFailureDto
{
    public string Email { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}

/// <summary>What an anonymous visitor is allowed to learn from an invitation token.</summary>
public class InvitationPreviewDto
{
    public string Email { get; set; } = string.Empty;
    public List<string> RoleNames { get; set; } = new();
    public string? TenantName { get; set; }
    public DateTime ExpiresAt { get; set; }
}

public class AcceptInvitationDto
{
    [Required]
    public string Token { get; set; } = string.Empty;

    [Required]
    [StringLength(256)]
    public string UserName { get; set; } = string.Empty;

    [StringLength(VBuildingConsts.MaxLengths.Name)]
    public string? Name { get; set; }

    [StringLength(VBuildingConsts.MaxLengths.Phone)]
    public string? PhoneNumber { get; set; }

    [Required]
    public string Password { get; set; } = string.Empty;
}
