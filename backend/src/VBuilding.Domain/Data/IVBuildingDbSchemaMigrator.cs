namespace VBuilding.Data;

/// <summary>Abstraction that keeps the domain layer free of any EF Core dependency.</summary>
public interface IVBuildingDbSchemaMigrator
{
    Task MigrateAsync();
}
