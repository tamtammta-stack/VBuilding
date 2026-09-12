using System.Text.RegularExpressions;

namespace VBuilding.Invitations;

/// <summary>
/// Splits and checks the free-text address box of the invite dialog. Kept out of the app service
/// because none of it needs the framework: it is string handling and nothing else.
/// </summary>
public static class InvitationEmailParser
{
    /// <summary>Deliberately permissive: real-world addresses vary, the mail server is the final judge.</summary>
    private static readonly Regex EmailPattern =
        new(@"^[^@\s]+@[^@\s.]+\.[^@\s]+$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly char[] Separators = { ',', ';', ' ', '\n', '\r', '\t' };

    /// <summary>Splits the free-text box and drops duplicates, keeping the order the admin typed.</summary>
    public static List<string> Split(string raw) =>
        raw.Split(Separators, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(x => x.Trim().Trim('<', '>').ToLowerInvariant())
            .Where(x => x.Length > 0)
            .Distinct()
            .ToList();

    public static bool IsValid(string email) => EmailPattern.IsMatch(email);
}
