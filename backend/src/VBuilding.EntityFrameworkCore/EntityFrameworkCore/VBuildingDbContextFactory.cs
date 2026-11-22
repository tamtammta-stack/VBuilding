using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace VBuilding.EntityFrameworkCore;

/// <summary>
/// Only used by `dotnet ef migrations ...` at design time.
/// The connection string is read from the DbMigrator project's appsettings.json.
/// </summary>
public class VBuildingDbContextFactory : IDesignTimeDbContextFactory<VBuildingDbContext>
{
    public VBuildingDbContext CreateDbContext(string[] args)
    {
        PostgreSqlCompatibility.Enable();
        var configuration = BuildConfiguration();

        var builder = new DbContextOptionsBuilder<VBuildingDbContext>()
            .UseNpgsql(configuration.GetConnectionString("Default"),
                npgsql => npgsql.MigrationsAssembly(PostgreSqlCompatibility.MigrationsAssembly));

        return new VBuildingDbContext(builder.Options);
    }

    private static IConfigurationRoot BuildConfiguration() =>
        new ConfigurationBuilder()
            .SetBasePath(Path.Combine(Directory.GetCurrentDirectory(), "../VBuilding.DbMigrator/"))
            .AddJsonFile("appsettings.json", optional: false)
            .AddJsonFile("appsettings.secrets.json", optional: true)
            .AddEnvironmentVariables()
            .Build();
}
