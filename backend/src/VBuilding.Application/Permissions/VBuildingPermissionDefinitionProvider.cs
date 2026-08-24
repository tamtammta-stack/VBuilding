using VBuilding.Localization;
using VBuilding.Permissions;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.Localization;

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

        var maintenance = group.AddPermission(VBuildingPermissions.MaintenanceRequests.Default, L("Permission:Maintenance"));
        maintenance.AddChild(VBuildingPermissions.MaintenanceRequests.Create, L("Permission:Create"));
        maintenance.AddChild(VBuildingPermissions.MaintenanceRequests.Edit, L("Permission:Edit"));
        maintenance.AddChild(VBuildingPermissions.MaintenanceRequests.Delete, L("Permission:Delete"));
        maintenance.AddChild(VBuildingPermissions.MaintenanceRequests.Assign, L("Permission:Assign"));
        maintenance.AddChild(VBuildingPermissions.MaintenanceRequests.Process, L("Permission:Process"));

        var reports = group.AddPermission(VBuildingPermissions.Reports.Default, L("Permission:Reports"));
        reports.AddChild(VBuildingPermissions.Reports.Export, L("Permission:Export"));
    }

    private static LocalizableString L(string name) => LocalizableString.Create<VBuildingResource>(name);
}
