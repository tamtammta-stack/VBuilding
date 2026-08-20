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
        var configuration = BuildConfiguration();

        var builder = new DbContextOptionsBuilder<VBuildingDbContext>()
            .UseSqlServer(configuration.GetConnectionString("Default"));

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
