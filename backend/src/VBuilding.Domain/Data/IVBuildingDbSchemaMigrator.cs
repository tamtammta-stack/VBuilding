namespace VBuilding.Data;

/// <summary>Tách abstraction để tầng Domain không phụ thuộc EF Core.</summary>
public interface IVBuildingDbSchemaMigrator
{
    Task MigrateAsync();
}
