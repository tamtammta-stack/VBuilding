using VBuilding.Localization;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.Localization;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Permissions;

/// <summary>
/// Declares the permission tree of the project. ABP's "Permissions" screen reads from here,
/// so a new permission only has to be declared here for administrators to grant it.
/// </summary>
public class VBuildingPermissionDefinitionProvider : PermissionDefinitionProvider
{
    public override void Define(IPermissionDefinitionContext context)
    {
        var group = context.AddGroup(VBuildingPermissions.GroupName, L("Permission:VBuilding"));

        var projects = group.AddPermission(VBuildingPermissions.Projects.Default, L("Permission:Projects"));
        projects.AddChild(VBuildingPermissions.Projects.Create, L("Permission:Create"));
        projects.AddChild(VBuildingPermissions.Projects.Edit, L("Permission:Edit"));
        projects.AddChild(VBuildingPermissions.Projects.Delete, L("Permission:Delete"));

        var buildings = group.AddPermission(VBuildingPermissions.Buildings.Default, L("Permission:Buildings"));
        buildings.AddChild(VBuildingPermissions.Buildings.Create, L("Permission:Create"));
        buildings.AddChild(VBuildingPermissions.Buildings.Edit, L("Permission:Edit"));
        buildings.AddChild(VBuildingPermissions.Buildings.Delete, L("Permission:Delete"));

        var floors = group.AddPermission(VBuildingPermissions.Floors.Default, L("Permission:Floors"));
        floors.AddChild(VBuildingPermissions.Floors.Create, L("Permission:Create"));
        floors.AddChild(VBuildingPermissions.Floors.Edit, L("Permission:Edit"));
        floors.AddChild(VBuildingPermissions.Floors.Delete, L("Permission:Delete"));

        var apartments = group.AddPermission(VBuildingPermissions.Apartments.Default, L("Permission:Apartments"));
        apartments.AddChild(VBuildingPermissions.Apartments.Create, L("Permission:Create"));
        apartments.AddChild(VBuildingPermissions.Apartments.Edit, L("Permission:Edit"));
        apartments.AddChild(VBuildingPermissions.Apartments.Delete, L("Permission:Delete"));

        var residents = group.AddPermission(VBuildingPermissions.Residents.Default, L("Permission:Residents"));
        residents.AddChild(VBuildingPermissions.Residents.Create, L("Permission:Create"));
        residents.AddChild(VBuildingPermissions.Residents.Edit, L("Permission:Edit"));
        residents.AddChild(VBuildingPermissions.Residents.Delete, L("Permission:Delete"));
        residents.AddChild(VBuildingPermissions.Residents.ManageAccount, L("Permission:ManageAccount"));

        var vehicles = group.AddPermission(VBuildingPermissions.Vehicles.Default, L("Permission:Vehicles"));
        vehicles.AddChild(VBuildingPermissions.Vehicles.Create, L("Permission:Create"));
        vehicles.AddChild(VBuildingPermissions.Vehicles.Edit, L("Permission:Edit"));
        vehicles.AddChild(VBuildingPermissions.Vehicles.Delete, L("Permission:Delete"));

        var pets = group.AddPermission(VBuildingPermissions.Pets.Default, L("Permission:Pets"));
        pets.AddChild(VBuildingPermissions.Pets.Manage, L("Permission:Edit"));

        group.AddPermission(VBuildingPermissions.Import.Default, L("Permission:Import"));

        var feeTypes = group.AddPermission(VBuildingPermissions.FeeTypes.Default, L("Permission:FeeTypes"));
        feeTypes.AddChild(VBuildingPermissions.FeeTypes.Create, L("Permission:Create"));
        feeTypes.AddChild(VBuildingPermissions.FeeTypes.Edit, L("Permission:Edit"));
        feeTypes.AddChild(VBuildingPermissions.FeeTypes.Delete, L("Permission:Delete"));

        var invoices = group.AddPermission(VBuildingPermissions.Invoices.Default, L("Permission:Invoices"));
        invoices.AddChild(VBuildingPermissions.Invoices.Create, L("Permission:Create"));
        invoices.AddChild(VBuildingPermissions.Invoices.Edit, L("Permission:Edit"));
        invoices.AddChild(VBuildingPermissions.Invoices.Delete, L("Permission:Delete"));
        invoices.AddChild(VBuildingPermissions.Invoices.Generate, L("Permission:Generate"));
        invoices.AddChild(VBuildingPermissions.Invoices.Collect, L("Permission:Collect"));

        // One child per row of the permission matrix in the specification: what a role may do to a
        // case is decided power by power, never by a single "manage cases" switch.
        var cases = group.AddPermission(VBuildingPermissions.Cases.Default, L("Permission:Cases"));
        cases.AddChild(VBuildingPermissions.Cases.Create, L("Permission:Create"));
        cases.AddChild(VBuildingPermissions.Cases.ViewAll, L("Permission:ViewAllCases"));
        cases.AddChild(VBuildingPermissions.Cases.ViewReporter, L("Permission:ViewReporter"));
        cases.AddChild(VBuildingPermissions.Cases.Assign, L("Permission:Assign"));
        cases.AddChild(VBuildingPermissions.Cases.ChangeSla, L("Permission:ChangeSla"));
        cases.AddChild(VBuildingPermissions.Cases.ChangeEta, L("Permission:ChangeEta"));
        cases.AddChild(VBuildingPermissions.Cases.Process, L("Permission:Process"));
        cases.AddChild(VBuildingPermissions.Cases.PublicNote, L("Permission:PublicNote"));
        cases.AddChild(VBuildingPermissions.Cases.InternalNote, L("Permission:InternalNote"));
        cases.AddChild(VBuildingPermissions.Cases.ProposeResolution, L("Permission:ProposeResolution"));
        cases.AddChild(VBuildingPermissions.Cases.Close, L("Permission:CloseCase"));
        cases.AddChild(VBuildingPermissions.Cases.Escalate, L("Permission:Escalate"));
        cases.AddChild(VBuildingPermissions.Cases.Emergency, L("Permission:Emergency"));

        var issueGroups = group.AddPermission(VBuildingPermissions.IssueGroups.Default, L("Permission:IssueGroups"));
        issueGroups.AddChild(VBuildingPermissions.IssueGroups.Create, L("Permission:Create"));
        issueGroups.AddChild(VBuildingPermissions.IssueGroups.Edit, L("Permission:Edit"));
        issueGroups.AddChild(VBuildingPermissions.IssueGroups.Delete, L("Permission:Delete"));

        var invitations = group.AddPermission(VBuildingPermissions.Invitations.Default, L("Permission:Invitations"));
        invitations.AddChild(VBuildingPermissions.Invitations.Create, L("Permission:Invite"));
        invitations.AddChild(VBuildingPermissions.Invitations.Resend, L("Permission:Resend"));
        invitations.AddChild(VBuildingPermissions.Invitations.Revoke, L("Permission:Revoke"));

        DefinePlans(group);

        DefinePermissionHistory(group);

        var reports = group.AddPermission(VBuildingPermissions.Reports.Default, L("Permission:Reports"));
        reports.AddChild(VBuildingPermissions.Reports.Export, L("Permission:Export"));
    }

    /// <summary>
    /// The catalogue is host data, but the tree is split rather than made host-only as a whole.
    ///
    /// ABP's permission checker returns false for a host-side permission the moment there is a
    /// current tenant, so marking the parent Host would take PlanAppService.GetMyUsageAsync with
    /// it — and a workspace administrator who cannot see their own ceiling only discovers it when
    /// a create fails. So the parent stays on both sides, carrying nothing but the right to read
    /// your own subscription, while every write that touches what the operator sells is Host.
    /// </summary>
    private static void DefinePlans(PermissionGroupDefinition group)
    {
        var plans = group.AddPermission(VBuildingPermissions.Plans.Default, L("Permission:Plans"));

        // Reading the price list is a separate right from reading your own subscription: the tiers,
        // their prices and the customer count per tier are the operator's, and the parent
        // permission is granted to a manager inside every tenant.
        plans.AddChild(VBuildingPermissions.Plans.ViewCatalogue, L("Permission:ViewPlanCatalogue"),
            multiTenancySide: MultiTenancySides.Host);
        plans.AddChild(VBuildingPermissions.Plans.Create, L("Permission:Create"),
            multiTenancySide: MultiTenancySides.Host);
        plans.AddChild(VBuildingPermissions.Plans.Edit, L("Permission:Edit"),
            multiTenancySide: MultiTenancySides.Host);
        plans.AddChild(VBuildingPermissions.Plans.Delete, L("Permission:Delete"),
            multiTenancySide: MultiTenancySides.Host);
        plans.AddChild(VBuildingPermissions.Plans.Assign, L("Permission:AssignPlan"),
            multiTenancySide: MultiTenancySides.Host);
    }

    private static void DefinePermissionHistory(PermissionGroupDefinition group) =>
        group.AddPermission(VBuildingPermissions.PermissionHistory.Default, L("Permission:PermissionHistory"));

    private static LocalizableString L(string name) => LocalizableString.Create<VBuildingResource>(name);
}
