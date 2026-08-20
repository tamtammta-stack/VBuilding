namespace VBuilding;

/// <summary>
/// Business error codes. ABP looks the display text up in the localization files by these codes,
/// so clients receive the message in their own language without hard-coding it in the backend.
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
