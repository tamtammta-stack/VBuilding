namespace VBuilding.Buildings;

/// <summary>
/// Management reads this as two states, empty or lived in; the three lived-in values only say
/// who is there. Anything but <see cref="Vacant"/> therefore counts as occupied, and screens
/// group the values that way rather than listing four equals.
/// </summary>
public enum ApartmentStatus
{
    /// <summary>Vacant</summary>
    Vacant = 0,

    /// <summary>Owner lives here</summary>
    Occupied = 1,

    /// <summary>Rented out</summary>
    Renting = 2,

    /// <summary>Under repair</summary>
    UnderRepair = 3
}
