using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VBuilding.Migrations
{
    /// <inheritdoc />
    public partial class Case_Code_UniquePerTenant : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_AppCases_Code",
                table: "AppCases");

            migrationBuilder.CreateIndex(
                name: "IX_AppCases_TenantId_Code",
                table: "AppCases",
                columns: new[] { "TenantId", "Code" },
                unique: true,
                filter: "[IsDeleted] = 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_AppCases_TenantId_Code",
                table: "AppCases");

            migrationBuilder.CreateIndex(
                name: "IX_AppCases_Code",
                table: "AppCases",
                column: "Code",
                unique: true,
                filter: "[IsDeleted] = 0");
        }
    }
}
