namespace VBuilding.Permissions;

/// <summary>
/// Tên permission dùng chung cho cả PermissionDefinitionProvider (tầng Application),
/// [Authorize] trên các AppService và phần seed dữ liệu (tầng Domain).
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
}

/// <summary>Vai trò mặc định được tạo sẵn khi seed.</summary>
public static class VBuildingRoles
{
    public const string Admin = "admin";
    public const string Manager = "manager";
    public const string Security = "security";
    public const string Technician = "technician";
    public const string Resident = "resident";
}
