namespace VBuilding.Residents;

public enum ResidentType
{
    /// <summary>Chủ hộ</summary>
    Owner = 0,

    /// <summary>Người thuê</summary>
    Tenant = 1,

    /// <summary>Thành viên gia đình</summary>
    FamilyMember = 2,

    /// <summary>Người được ủy quyền</summary>
    Authorized = 3
}

public enum Gender
{
    Unknown = 0,
    Male = 1,
    Female = 2
}
