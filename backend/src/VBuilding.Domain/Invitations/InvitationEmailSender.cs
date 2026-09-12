using System.Net;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using VBuilding.Localization;
using VBuilding.Settings;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Emailing;
using Volo.Abp.Settings;

namespace VBuilding.Invitations;

public interface IInvitationEmailSender
{
    /// <summary>Returns false when the mail server refused the message; the invitation still exists.</summary>
    Task<bool> SendAsync(UserInvitation invitation, string token, string? invitedByName);
}

/// <summary>
/// Builds and sends the invitation email. The body is composed in code rather than in a Razor
/// template so the domain project keeps no dependency on the web stack; every visible string
/// comes from the localization files.
/// </summary>
public class InvitationEmailSender : IInvitationEmailSender, ITransientDependency
{
    private readonly IEmailSender _emailSender;
    private readonly ISettingProvider _settingProvider;
    private readonly IStringLocalizer<VBuildingResource> _localizer;
    private readonly ILogger<InvitationEmailSender> _logger;

    public InvitationEmailSender(
        IEmailSender emailSender,
        ISettingProvider settingProvider,
        IStringLocalizer<VBuildingResource> localizer,
        ILogger<InvitationEmailSender> logger)
    {
        _emailSender = emailSender;
        _settingProvider = settingProvider;
        _localizer = localizer;
        _logger = logger;
    }

    public async Task<bool> SendAsync(UserInvitation invitation, string token, string? invitedByName)
    {
        var clientUrl = (await _settingProvider.GetOrNullAsync(VBuildingSettings.Invitations.ClientUrl)
                         ?? VBuildingSettings.Defaults.ClientUrl).TrimEnd('/');

        var link = $"{clientUrl}/accept-invite?token={WebUtility.UrlEncode(token)}";
        var roles = string.Join(", ", invitation.GetRoleNames());
        var subject = _localizer["Invitation:EmailSubject"].Value;
        var body = BuildBody(link, roles, invitation.ExpiresAt, invitedByName);

        try
        {
            await _emailSender.SendAsync(invitation.Email, subject, body, isBodyHtml: true);
            return true;
        }
        catch (Exception ex)
        {
            // A failed send must not roll back the invitation: the row is what lets an admin
            // re-send from the UI, and losing it would leave no trace of the attempt.
            _logger.LogError(ex, "Could not send the invitation email to {Email}", invitation.Email);
            return false;
        }
    }

    private string BuildBody(string link, string roles, DateTime expiresAt, string? invitedByName)
    {
        var greeting = _localizer["Invitation:EmailGreeting"].Value;
        var intro = invitedByName.IsNullOrWhiteSpace()
            ? _localizer["Invitation:EmailIntro"].Value
            : _localizer["Invitation:EmailIntroBy", invitedByName!].Value;
        var rolesLabel = _localizer["Invitation:EmailRoles"].Value;
        var action = _localizer["Invitation:EmailAction"].Value;
        var expiry = _localizer["Invitation:EmailExpiry", expiresAt.ToString("dd/MM/yyyy HH:mm") + " UTC"].Value;
        var fallback = _localizer["Invitation:EmailFallback"].Value;
        var footer = _localizer["Invitation:EmailFooter"].Value;

        // Escaped because the role names and the inviter's display name are user-supplied.
        var safeRoles = WebUtility.HtmlEncode(roles);
        var safeIntro = WebUtility.HtmlEncode(intro);

        return $"""
                <div style="font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#f4f6f8;padding:32px">
                  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e3e8ef">
                    <div style="background:#12b3a8;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:600">VBuilding</div>
                    <div style="padding:28px;color:#1f2933;font-size:15px;line-height:1.6">
                      <p style="margin:0 0 12px">{WebUtility.HtmlEncode(greeting)}</p>
                      <p style="margin:0 0 20px">{safeIntro}</p>
                      <p style="margin:0 0 20px"><strong>{WebUtility.HtmlEncode(rolesLabel)}</strong> {safeRoles}</p>
                      <p style="margin:0 0 28px">
                        <a href="{WebUtility.HtmlEncode(link)}" style="display:inline-block;background:#12b3a8;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600">{WebUtility.HtmlEncode(action)}</a>
                      </p>
                      <p style="margin:0 0 8px;color:#616e7c;font-size:13px">{WebUtility.HtmlEncode(expiry)}</p>
                      <p style="margin:0 0 4px;color:#616e7c;font-size:13px">{WebUtility.HtmlEncode(fallback)}</p>
                      <p style="margin:0;word-break:break-all;font-size:12px;color:#12b3a8">{WebUtility.HtmlEncode(link)}</p>
                    </div>
                    <div style="padding:16px 28px;background:#f9fafb;color:#7b8794;font-size:12px">{WebUtility.HtmlEncode(footer)}</div>
                  </div>
                </div>
                """;
    }
}
