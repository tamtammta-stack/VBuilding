using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Permissions;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Guids;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;
using Volo.Abp.PermissionManagement;

namespace VBuilding.Data;

/// <summary>
/// Creates the static roles and re-applies their permission set on every run, so a permission
/// added to the table below also reaches installations that were seeded earlier.
/// </summary>
public class RoleSeeder : ITransientDependency
{
    /// <summary>
    /// The four roles of the MVP specification, granted exactly what section 16 of that document
    /// says and nothing more. Where a row reads "theo quyền" the permission is granted and the
    /// narrowing happens per case at read time, because "which cases" is data, not a permission.
    ///
    /// Billing is intentionally absent from every role: the specification puts payments, debt and
    /// invoicing outside the MVP, so the screens stay in the codebase but nobody sees the menu.
    /// </summary>
    private static readonly (string Name, string[] Permissions)[] RoleDefinitions =
    {
        // Cư dân — raises cases, follows their own, replies to what management writes publicly.
        // No ViewAll, which is what confines them to their own cases.
        (VBuildingRoles.Resident, new[]
        {
            // The building and apartment lookups feed the shared pickers; without them the
            // create-case form would have nothing to show.
            VBuildingPermissions.Projects.Default,
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default,
            VBuildingPermissions.Cases.Default,
            VBuildingPermissions.Cases.Create,
            VBuildingPermissions.Cases.PublicNote,
            VBuildingPermissions.IssueGroups.Default
        }),

        // Chủ đầu tư and Đối tác — outsiders to the building's operation who nevertheless raise
        // and follow cases of their own. Same footprint as a resident; the reporter kind on the
        // case is what tells them apart.
        (VBuildingRoles.Investor, new[]
        {
            VBuildingPermissions.Projects.Default,
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default,
            VBuildingPermissions.Cases.Default,
            VBuildingPermissions.Cases.Create,
            VBuildingPermissions.Cases.PublicNote,
            VBuildingPermissions.IssueGroups.Default
        }),
        (VBuildingRoles.Partner, new[]
        {
            VBuildingPermissions.Projects.Default,
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default,
            VBuildingPermissions.Cases.Default,
            VBuildingPermissions.Cases.Create,
            VBuildingPermissions.Cases.PublicNote,
            VBuildingPermissions.IssueGroups.Default
        }),

        // Nhân viên BQL — verifies and handles. May move the ETA and propose completion, but
        // may not assign work, change the commitment, or close anything. No ViewAll: a handler
        // works the cases the coordinator assigned to them, not the whole intake.
        (VBuildingRoles.Staff, new[]
        {
            VBuildingPermissions.Projects.Default,
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default,
            VBuildingPermissions.Residents.Default,
            VBuildingPermissions.Vehicles.Default,
            VBuildingPermissions.Cases.Default,
            VBuildingPermissions.Cases.Create,
            VBuildingPermissions.Cases.ViewReporter,
            VBuildingPermissions.Cases.Process,
            VBuildingPermissions.Cases.ChangeEta,
            VBuildingPermissions.Cases.PublicNote,
            VBuildingPermissions.Cases.InternalNote,
            VBuildingPermissions.Cases.ProposeResolution,
            VBuildingPermissions.Cases.Emergency,
            VBuildingPermissions.IssueGroups.Default
        }),

        // Trưởng BQL — the coordinator, and the only role that may assign, retime and close.
        (VBuildingRoles.Manager, new[]
        {
            VBuildingPermissions.Projects.Default, VBuildingPermissions.Projects.Create,
            VBuildingPermissions.Projects.Edit, VBuildingPermissions.Projects.Delete,
            VBuildingPermissions.Buildings.Default, VBuildingPermissions.Buildings.Edit,
            VBuildingPermissions.Floors.Default, VBuildingPermissions.Floors.Create,
            VBuildingPermissions.Floors.Edit, VBuildingPermissions.Floors.Delete,
            VBuildingPermissions.Apartments.Default, VBuildingPermissions.Apartments.Create,
            VBuildingPermissions.Apartments.Edit, VBuildingPermissions.Apartments.Delete,
            VBuildingPermissions.Residents.Default, VBuildingPermissions.Residents.Create,
            VBuildingPermissions.Residents.Edit, VBuildingPermissions.Residents.Delete,
            VBuildingPermissions.Residents.ManageAccount,
            VBuildingPermissions.Vehicles.Default, VBuildingPermissions.Vehicles.Create,
            VBuildingPermissions.Vehicles.Edit, VBuildingPermissions.Vehicles.Delete,
            VBuildingPermissions.Pets.Default, VBuildingPermissions.Pets.Manage,
            VBuildingPermissions.Import.Default,
            VBuildingPermissions.Cases.Default, VBuildingPermissions.Cases.Create,
            VBuildingPermissions.Cases.ViewAll, VBuildingPermissions.Cases.ViewReporter,
            VBuildingPermissions.Cases.Assign, VBuildingPermissions.Cases.ChangeSla,
            VBuildingPermissions.Cases.ChangeEta, VBuildingPermissions.Cases.Process,
            VBuildingPermissions.Cases.PublicNote, VBuildingPermissions.Cases.InternalNote,
            VBuildingPermissions.Cases.ProposeResolution, VBuildingPermissions.Cases.Close,
            VBuildingPermissions.Cases.Escalate, VBuildingPermissions.Cases.Emergency,
            VBuildingPermissions.IssueGroups.Default, VBuildingPermissions.IssueGroups.Create,
            VBuildingPermissions.IssueGroups.Edit, VBuildingPermissions.IssueGroups.Delete,
            VBuildingPermissions.Reports.Default, VBuildingPermissions.Reports.Export,
            // Whoever assigns rights is answerable for them, so the coordinator reads the history.
            VBuildingPermissions.PermissionHistory.Default,
            // Read-only on the subscription: the coordinator runs the workspace, so they have to
            // see how close it is to its ceiling. The four write permissions are host-side and
            // cannot be granted inside a tenant at all.
            VBuildingPermissions.Plans.Default,
            VBuildingPermissions.Invitations.Default, VBuildingPermissions.Invitations.Create,
            VBuildingPermissions.Invitations.Resend, VBuildingPermissions.Invitations.Revoke,
            IdentityPermissions.Users.Default, IdentityPermissions.Users.Create,
            IdentityPermissions.Users.Update,
            // Managers assign roles to users but must not be able to widen a role itself,
            // which is why Roles.ManagePermissions stays with the administrator.
            IdentityPermissions.Roles.Default
        }),

        // Ban quản trị — oversight. Reads everything and may close a case in the situations the
        // matrix allows, but never assigns work or sets the operational timing.
        (VBuildingRoles.Board, new[]
        {
            VBuildingPermissions.Projects.Default,
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default,
            VBuildingPermissions.Residents.Default,
            VBuildingPermissions.Cases.Default, VBuildingPermissions.Cases.Create,
            VBuildingPermissions.Cases.ViewAll, VBuildingPermissions.Cases.ViewReporter,
            VBuildingPermissions.Cases.PublicNote, VBuildingPermissions.Cases.InternalNote,
            VBuildingPermissions.Cases.Close,
            VBuildingPermissions.IssueGroups.Default,
            VBuildingPermissions.Reports.Default, VBuildingPermissions.Reports.Export,
            VBuildingPermissions.PermissionHistory.Default
        })
    };

    /// <summary>
    /// Defaults that were granted by an earlier version and have since been taken back. Granting
    /// alone cannot express that, so these are prohibited on every run — which also means a
    /// workspace that wants one of them back has to give it to a role of its own.
    /// </summary>
    private static readonly (string Role, string Permission)[] WithdrawnDefaults =
    {
        (VBuildingRoles.Staff, VBuildingPermissions.Cases.ViewAll)
    };

    private readonly IdentityRoleManager _roleManager;
    private readonly IIdentityRoleRepository _roleRepository;
    private readonly IPermissionManager _permissionManager;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;

    public ILogger<RoleSeeder> Logger { get; set; }

    public RoleSeeder(
        IdentityRoleManager roleManager,
        IIdentityRoleRepository roleRepository,
        IPermissionManager permissionManager,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant)
    {
        _roleManager = roleManager;
        _roleRepository = roleRepository;
        _permissionManager = permissionManager;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
        Logger = NullLogger<RoleSeeder>.Instance;
    }

    public async Task SeedAsync()
    {
        foreach (var (name, permissions) in RoleDefinitions)
        {
            var role = await _roleRepository.FindByNormalizedNameAsync(name.ToUpperInvariant());
            if (role is null)
            {
                role = new IdentityRole(_guidGenerator.Create(), name, _currentTenant.Id)
                {
                    IsStatic = true,
                    IsPublic = true
                };
                (await _roleManager.CreateAsync(role)).CheckErrors();
                Logger.LogInformation("Created role {Role}", name);
            }

            foreach (var permission in permissions)
                await _permissionManager.SetForRoleAsync(role.Name, permission, true);
        }

        foreach (var (role, permission) in WithdrawnDefaults)
            await _permissionManager.SetForRoleAsync(role, permission, false);
    }
}
