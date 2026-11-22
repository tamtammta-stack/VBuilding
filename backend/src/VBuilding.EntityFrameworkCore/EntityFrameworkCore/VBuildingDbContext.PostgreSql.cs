using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;

namespace VBuilding.EntityFrameworkCore;

/// <summary>
/// The postgresql branch's only addition to the model. OnModelCreating is shared verbatim with
/// main, which targets SQL Server, so instead of editing it the differences are applied here as
/// a convention that runs once the model is complete. That keeps merges from main conflict-free
/// and covers entities main adds later without anyone remembering to touch this branch.
/// </summary>
public partial class VBuildingDbContext
{
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        base.ConfigureConventions(configurationBuilder);
        configurationBuilder.Conventions.Add(_ => new PostgreSqlModelConvention());
    }
}

/// <summary>
/// Rewrites the two SQL Server habits of the shared model:
/// <list type="bullet">
/// <item>Index filters written as <c>[IsDeleted] = 0</c> become <c>"IsDeleted" = false</c>.</item>
/// <item>Text columns become <c>citext</c>, so the many <c>Contains(filter)</c> searches stay
/// case-insensitive as they are on SQL Server's default collation.</item>
/// </list>
/// </summary>
public partial class PostgreSqlModelConvention : IModelFinalizingConvention
{
    private const string CaseInsensitiveText = "citext";

    public void ProcessModelFinalizing(
        IConventionModelBuilder modelBuilder, IConventionContext<IConventionModelBuilder> context)
    {
        modelBuilder.HasPostgresExtension(CaseInsensitiveText);

        foreach (var entityType in modelBuilder.Metadata.GetEntityTypes())
        {
            foreach (var property in entityType.GetDeclaredProperties())
            {
                if (property.ClrType == typeof(string) && property.GetColumnType() is null)
                    property.Builder.HasColumnType(CaseInsensitiveText);
            }

            // Through IMutableIndex: OnModelCreating set these filters explicitly, and a
            // convention-level write (index.Builder.HasFilter) is silently outranked by that.
            foreach (var index in entityType.GetDeclaredIndexes().Cast<IMutableIndex>())
            {
                if (index.GetFilter() is { } filter)
                    index.SetFilter(TranslateFilter(filter));
            }
        }
    }

    /// <summary><c>[Column] = 0|1</c> → <c>"Column" = false|true</c>; quoting for anything else.</summary>
    internal static string TranslateFilter(string filter)
    {
        var booleans = BooleanComparison().Replace(filter,
            m => $"\"{m.Groups[1].Value}\" = {(m.Groups[2].Value == "1" ? "true" : "false")}");

        return BracketedIdentifier().Replace(booleans, m => $"\"{m.Groups[1].Value}\"");
    }

    [GeneratedRegex(@"\[(Is\w+)\]\s*=\s*([01])")]
    private static partial Regex BooleanComparison();

    [GeneratedRegex(@"\[(\w+)\]")]
    private static partial Regex BracketedIdentifier();
}
