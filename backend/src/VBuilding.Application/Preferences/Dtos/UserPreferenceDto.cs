using System.ComponentModel.DataAnnotations;

namespace VBuilding.Preferences.Dtos;

/// <summary>UI preferences of the signed-in user.</summary>
public class UserPreferenceDto
{
    /// <summary>light | dark | system</summary>
    [Required, RegularExpression("^(light|dark|system)$")]
    public string ThemeMode { get; set; } = default!;

    /// <summary>Hex colour, e.g. #1565c0.</summary>
    [Required, RegularExpression("^#([0-9a-fA-F]{6})$")]
    public string AccentColor { get; set; } = default!;

    /// <summary>comfortable | compact</summary>
    [Required, RegularExpression("^(comfortable|compact)$")]
    public string Density { get; set; } = default!;

    [Range(0, 24)]
    public int BorderRadius { get; set; }

    [Range(12, 18)]
    public int FontSize { get; set; }
}
