namespace VBuilding.EntityFrameworkCore;

/// <summary>
/// Makes Npgsql treat <see cref="DateTime"/> the way SQL Server does on main: a plain
/// "timestamp without time zone" holding UTC values. Without it Npgsql maps DateTime to
/// timestamptz and throws on every value whose Kind is not Utc, which DTO dates and query
/// parameters routinely are. Keeping main's semantics means the frontend's UTC handling in
/// utils/format.js stays correct on both branches.
/// </summary>
public static class PostgreSqlCompatibility
{
    /// <summary>Assembly holding the PostgreSQL migrations; see its project file for why it is separate.</summary>
    public const string MigrationsAssembly = "VBuilding.PostgreSqlMigrations";

    public static void Enable() =>
        AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);
}
