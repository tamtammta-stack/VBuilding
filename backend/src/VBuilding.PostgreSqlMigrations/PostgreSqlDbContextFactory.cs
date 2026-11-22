using Microsoft.EntityFrameworkCore.Design;
using VBuilding.EntityFrameworkCore;

namespace VBuilding.PostgreSqlMigrations;

/// <summary>
/// Lets `dotnet ef` run with this project as both target and startup: EF only looks for a
/// design-time factory in the startup assembly, and the real one lives in EntityFrameworkCore.
/// </summary>
public class PostgreSqlDbContextFactory : IDesignTimeDbContextFactory<VBuildingDbContext>
{
    public VBuildingDbContext CreateDbContext(string[] args) =>
        new VBuildingDbContextFactory().CreateDbContext(args);
}
