using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VBuilding.Migrations;

/// <inheritdoc />
public partial class Project_Above_Building : Migration
{
    /// <summary>
    /// Every building must end up under a project, so before the foreign key goes on, each tenant
    /// that already owns buildings (the host included) gets one default project holding them all.
    /// Management can rename it or move buildings out of it afterwards.
    /// </summary>
    private const string BackfillDefaultProjects = """
        INSERT INTO [AppProjects] ([Id], [TenantId], [Code], [Name], [Address], [IsActive],
            [ExtraProperties], [ConcurrencyStamp], [CreationTime], [IsDeleted])
        SELECT NEWID(), t.[TenantId], N'DEFAULT', N'Dự án mặc định', NULL, 1,
            N'{}', LOWER(REPLACE(CONVERT(nvarchar(36), NEWID()), '-', '')), GETUTCDATE(), 0
        FROM (SELECT DISTINCT [TenantId] FROM [AppBuildings]) AS t;

        UPDATE b SET b.[ProjectId] = p.[Id]
        FROM [AppBuildings] AS b
        INNER JOIN [AppProjects] AS p
            ON p.[Code] = N'DEFAULT'
            AND (p.[TenantId] = b.[TenantId] OR (p.[TenantId] IS NULL AND b.[TenantId] IS NULL));
        """;

    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<Guid>(
            name: "ProjectId",
            table: "AppBuildings",
            type: "uniqueidentifier",
            nullable: false,
            defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

        migrationBuilder.CreateTable(
            name: "AppProjects",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                Code = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                Address = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                IsActive = table.Column<bool>(type: "bit", nullable: false),
                ExtraProperties = table.Column<string>(type: "nvarchar(max)", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "datetime2", nullable: false),
                CreatorId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "datetime2", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                IsDeleted = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "datetime2", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppProjects", x => x.Id);
            });

        migrationBuilder.Sql(BackfillDefaultProjects);

        migrationBuilder.CreateIndex(
            name: "IX_AppBuildings_ProjectId",
            table: "AppBuildings",
            column: "ProjectId");

        migrationBuilder.CreateIndex(
            name: "IX_AppProjects_TenantId_Code",
            table: "AppProjects",
            columns: new[] { "TenantId", "Code" },
            unique: true,
            filter: "[IsDeleted] = 0");

        migrationBuilder.AddForeignKey(
            name: "FK_AppBuildings_AppProjects_ProjectId",
            table: "AppBuildings",
            column: "ProjectId",
            principalTable: "AppProjects",
            principalColumn: "Id",
            onDelete: ReferentialAction.Restrict);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_AppBuildings_AppProjects_ProjectId",
            table: "AppBuildings");

        migrationBuilder.DropTable(
            name: "AppProjects");

        migrationBuilder.DropIndex(
            name: "IX_AppBuildings_ProjectId",
            table: "AppBuildings");

        migrationBuilder.DropColumn(
            name: "ProjectId",
            table: "AppBuildings");
    }
}
