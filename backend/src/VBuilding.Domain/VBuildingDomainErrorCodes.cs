namespace VBuilding;

/// <summary>
/// Mã lỗi nghiệp vụ. ABP tự tra cứu chuỗi hiển thị trong file localization theo mã này,
/// nên client nhận được thông báo đúng ngôn ngữ mà không cần hardcode ở backend.
/// </summary>
public static class VBuildingDomainErrorCodes
{
    public const string ApartmentCodeAlreadyExists = "VBuilding:ApartmentCodeAlreadyExists";
    public const string FloorLevelAlreadyExists = "VBuilding:FloorLevelAlreadyExists";
    public const string PlateNumberAlreadyExists = "VBuilding:PlateNumberAlreadyExists";
    public const string ApartmentHasResidents = "VBuilding:ApartmentHasResidents";
    public const string ApartmentHasVehicles = "VBuilding:ApartmentHasVehicles";
    public const string ApartmentHasPets = "VBuilding:ApartmentHasPets";
    public const string FloorHasApartments = "VBuilding:FloorHasApartments";
    public const string BuildingHasFloors = "VBuilding:BuildingHasFloors";
    public const string ResidentOwnsVehicle = "VBuilding:ResidentOwnsVehicle";
    public const string ResidentNotInApartment = "VBuilding:ResidentNotInApartment";
    public const string ResidentAlreadyHasAccount = "VBuilding:ResidentAlreadyHasAccount";
}
