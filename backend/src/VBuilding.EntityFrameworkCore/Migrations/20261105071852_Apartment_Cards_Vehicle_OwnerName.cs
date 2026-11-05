using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VBuilding.Migrations
{
    /// <inheritdoc />
    public partial class Apartment_Cards_Vehicle_OwnerName : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OwnerName",
                table: "AppVehicles",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BicycleCards",
                table: "AppApartments",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "CarCards",
                table: "AppApartments",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "ElevatorCards",
                table: "AppApartments",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "MotorbikeCards",
                table: "AppApartments",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "OwnerName",
                table: "AppVehicles");

            migrationBuilder.DropColumn(
                name: "BicycleCards",
                table: "AppApartments");

            migrationBuilder.DropColumn(
                name: "CarCards",
                table: "AppApartments");

            migrationBuilder.DropColumn(
                name: "ElevatorCards",
                table: "AppApartments");

            migrationBuilder.DropColumn(
                name: "MotorbikeCards",
                table: "AppApartments");
        }
    }
}
