using Volo.Abp;

namespace VBuilding.Buildings;

/// <summary>
/// How many access cards of each kind an apartment holds. One value rather than four loose
/// columns on the apartment, so the counts travel together and the form cannot save half of them.
/// </summary>
public sealed record IssuedCards(int Elevator, int Car, int Motorbike, int Bicycle)
{
    /// <summary>Nobody hands out more cards than this to one apartment; a bigger number is a typo.</summary>
    public const int MaxPerKind = 100;

    public static readonly IssuedCards None = new(0, 0, 0, 0);

    public static IssuedCards Of(int elevator, int car, int motorbike, int bicycle) =>
        new(CheckCount(elevator, nameof(elevator)), CheckCount(car, nameof(car)),
            CheckCount(motorbike, nameof(motorbike)), CheckCount(bicycle, nameof(bicycle)));

    private static int CheckCount(int value, string name) =>
        Check.Range(value, name, 0, MaxPerKind);
}
