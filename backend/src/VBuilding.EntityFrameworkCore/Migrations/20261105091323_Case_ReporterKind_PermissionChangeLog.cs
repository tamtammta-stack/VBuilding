using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VBuilding.Migrations;

/// <inheritdoc />
public partial class Case_ReporterKind_PermissionChangeLog : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "ReporterKind",
            table: "AppCases",
            type: "int",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.CreateTable(
            name: "AppPermissionChangeLogs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                TargetKind = table.Column<int>(type: "int", nullable: false),
                TargetKey = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                TargetName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                ChangeKind = table.Column<int>(type: "int", nullable: false),
                ItemName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                IsGranted = table.Column<bool>(type: "bit", nullable: false),
                CreationTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatorId = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppPermissionChangeLogs", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_AppPermissionChangeLogs_TenantId_CreationTime",
            table: "AppPermissionChangeLogs",
            columns: new[] { "TenantId", "CreationTime" });

        migrationBuilder.CreateIndex(
            name: "IX_AppPermissionChangeLogs_TenantId_TargetKey",
            table: "AppPermissionChangeLogs",
            columns: new[] { "TenantId", "TargetKey" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "AppPermissionChangeLogs");

        migrationBuilder.DropColumn(
            name: "ReporterKind",
            table: "AppCases");
    }
}
