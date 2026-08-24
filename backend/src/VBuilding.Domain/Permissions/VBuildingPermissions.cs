namespace VBuilding.Permissions;

/// <summary>
/// Permission names shared by the PermissionDefinitionProvider (application layer),
/// the [Authorize] attributes on app services and the data seeder (domain layer).
/// </summary>
public static class VBuildingPermissions
{
    public const string GroupName = "VBuilding";

    public static class Buildings
    {
        public const string Default = GroupName + ".Buildings";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Floors
    {
        public const string Default = GroupName + ".Floors";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Apartments
    {
        public const string Default = GroupName + ".Apartments";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Residents
    {
        public const string Default = GroupName + ".Residents";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
        public const string ManageAccount = Default + ".ManageAccount";
    }

    public static class Vehicles
    {
        public const string Default = GroupName + ".Vehicles";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Pets
    {
        public const string Default = GroupName + ".Pets";
        public const string Manage = Default + ".Manage";
    }

    public static class Import
    {
        public const string Default = GroupName + ".Import";
    }

    public static class FeeTypes
    {
        public const string Default = GroupName + ".FeeTypes";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Invoices
    {
        public const string Default = GroupName + ".Invoices";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";

        /// <summary>Bulk-create the invoices of a billing period.</summary>
        public const string Generate = Default + ".Generate";

        /// <summary>Record money received against an invoice.</summary>
        public const string Collect = Default + ".Collect";
    }

    public static class MaintenanceRequests
    {
        public const string Default = GroupName + ".Maintenance";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
        public const string Assign = Default + ".Assign";

        /// <summary>Move a ticket through its statuses.</summary>
        public const string Process = Default + ".Process";
    }

    public static class Reports
    {
        public const string Default = GroupName + ".Reports";
        public const string Export = Default + ".Export";
    }
}

/// <summary>Default roles created during seeding.</summary>
public static class VBuildingRoles
{
    public const string Admin = "admin";
    public const string Manager = "manager";
    public const string Security = "security";
    public const string Technician = "technician";
    public const string Resident = "resident";
}
