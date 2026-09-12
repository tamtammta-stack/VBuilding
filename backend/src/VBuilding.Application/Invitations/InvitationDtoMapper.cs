using VBuilding.Invitations.Dtos;

namespace VBuilding.Invitations;

/// <summary>
/// The one place invitation DTOs are built, so the paged list and the single-row responses of
/// resend/revoke can never drift apart.
/// </summary>
public static class InvitationDtoMapper
{
    /// <summary>
    /// The joined names are passed in rather than looked up here: the list resolves them in SQL,
    /// while the single-row paths fetch them one by one.
    /// </summary>
    public static InvitationDto ToDto(UserInvitation invitation, string? buildingName, string? invitedBy,
        DateTime now) =>
        new()
        {
            Id = invitation.Id,
            Email = invitation.Email,
            RoleNames = invitation.GetRoleNames().ToList(),
            BuildingId = invitation.BuildingId,
            BuildingName = buildingName,
            Status = invitation.Status,
            IsExpired = invitation.IsExpired(now),
            ExpiresAt = invitation.ExpiresAt,
            LastSentAt = invitation.LastSentAt,
            SendCount = invitation.SendCount,
            CreationTime = invitation.CreationTime,
            InvitedBy = invitedBy
        };

    public static InvitationFailureDto Failure(string email, string reason) =>
        new() { Email = email, Reason = reason };
}
