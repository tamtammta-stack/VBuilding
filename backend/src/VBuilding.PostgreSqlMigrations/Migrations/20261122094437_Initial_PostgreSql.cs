using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VBuilding.Migrations;

/// <inheritdoc />
public partial class Initial_PostgreSql : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterDatabase()
            .Annotation("Npgsql:PostgresExtension:citext", ",,");

        migrationBuilder.CreateTable(
            name: "AbpClaimTypes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                Required = table.Column<bool>(type: "boolean", nullable: false),
                IsStatic = table.Column<bool>(type: "boolean", nullable: false),
                Regex = table.Column<string>(type: "citext", maxLength: 512, nullable: true),
                RegexDescription = table.Column<string>(type: "citext", maxLength: 128, nullable: true),
                Description = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                ValueType = table.Column<int>(type: "integer", nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpClaimTypes", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpFeatureGroups",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                DisplayName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpFeatureGroups", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpFeatures",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                GroupName = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                ParentName = table.Column<string>(type: "citext", maxLength: 128, nullable: true),
                DisplayName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                Description = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                DefaultValue = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                IsVisibleToClients = table.Column<bool>(type: "boolean", nullable: false),
                IsAvailableToHost = table.Column<bool>(type: "boolean", nullable: false),
                AllowedProviders = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                ValueType = table.Column<string>(type: "citext", maxLength: 2048, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpFeatures", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpFeatureValues",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                Value = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                ProviderName = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                ProviderKey = table.Column<string>(type: "citext", maxLength: 64, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpFeatureValues", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpLinkUsers",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                SourceUserId = table.Column<Guid>(type: "uuid", nullable: false),
                SourceTenantId = table.Column<Guid>(type: "uuid", nullable: true),
                TargetUserId = table.Column<Guid>(type: "uuid", nullable: false),
                TargetTenantId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpLinkUsers", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpOrganizationUnits",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ParentId = table.Column<Guid>(type: "uuid", nullable: true),
                Code = table.Column<string>(type: "citext", maxLength: 95, nullable: false),
                DisplayName = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                EntityVersion = table.Column<int>(type: "integer", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpOrganizationUnits", x => x.Id);
                table.ForeignKey(
                    name: "FK_AbpOrganizationUnits_AbpOrganizationUnits_ParentId",
                    column: x => x.ParentId,
                    principalTable: "AbpOrganizationUnits",
                    principalColumn: "Id");
            });

        migrationBuilder.CreateTable(
            name: "AbpPermissionGrants",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                ProviderName = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                ProviderKey = table.Column<string>(type: "citext", maxLength: 64, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpPermissionGrants", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpPermissionGroups",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                DisplayName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpPermissionGroups", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpPermissions",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                GroupName = table.Column<string>(type: "citext", maxLength: 128, nullable: true),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                ResourceName = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                ManagementPermissionName = table.Column<string>(type: "citext", maxLength: 128, nullable: true),
                ParentName = table.Column<string>(type: "citext", maxLength: 128, nullable: true),
                DisplayName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                IsEnabled = table.Column<bool>(type: "boolean", nullable: false),
                MultiTenancySide = table.Column<byte>(type: "smallint", nullable: false),
                Providers = table.Column<string>(type: "citext", maxLength: 128, nullable: true),
                StateCheckers = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpPermissions", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpResourcePermissionGrants",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                ProviderName = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                ProviderKey = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                ResourceName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                ResourceKey = table.Column<string>(type: "citext", maxLength: 256, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpResourcePermissionGrants", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpRoles",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Name = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                NormalizedName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                IsDefault = table.Column<bool>(type: "boolean", nullable: false),
                IsStatic = table.Column<bool>(type: "boolean", nullable: false),
                IsPublic = table.Column<bool>(type: "boolean", nullable: false),
                EntityVersion = table.Column<int>(type: "integer", nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpRoles", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpSecurityLogs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ApplicationName = table.Column<string>(type: "citext", maxLength: 96, nullable: true),
                Identity = table.Column<string>(type: "citext", maxLength: 96, nullable: true),
                Action = table.Column<string>(type: "citext", maxLength: 96, nullable: true),
                UserId = table.Column<Guid>(type: "uuid", nullable: true),
                UserName = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                TenantName = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                ClientId = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                CorrelationId = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                ClientIpAddress = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                BrowserInfo = table.Column<string>(type: "citext", maxLength: 512, nullable: true),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpSecurityLogs", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpSessions",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                SessionId = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                Device = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                DeviceInfo = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                ClientId = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                IpAddresses = table.Column<string>(type: "citext", maxLength: 2048, nullable: true),
                SignedIn = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                LastAccessed = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpSessions", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpSettingDefinitions",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                DisplayName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                Description = table.Column<string>(type: "citext", maxLength: 512, nullable: true),
                DefaultValue = table.Column<string>(type: "citext", maxLength: 2048, nullable: true),
                IsVisibleToClients = table.Column<bool>(type: "boolean", nullable: false),
                Providers = table.Column<string>(type: "citext", maxLength: 1024, nullable: true),
                IsInherited = table.Column<bool>(type: "boolean", nullable: false),
                IsEncrypted = table.Column<bool>(type: "boolean", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpSettingDefinitions", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpSettings",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                Value = table.Column<string>(type: "citext", maxLength: 2048, nullable: false),
                ProviderName = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                ProviderKey = table.Column<string>(type: "citext", maxLength: 64, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpSettings", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpTenants",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                NormalizedName = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                EntityVersion = table.Column<int>(type: "integer", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpTenants", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserDelegations",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                SourceUserId = table.Column<Guid>(type: "uuid", nullable: false),
                TargetUserId = table.Column<Guid>(type: "uuid", nullable: false),
                StartTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                EndTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserDelegations", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpUsers",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                UserName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                NormalizedUserName = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                Surname = table.Column<string>(type: "citext", maxLength: 64, nullable: true),
                Email = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                NormalizedEmail = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                EmailConfirmed = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                PasswordHash = table.Column<string>(type: "citext", maxLength: 256, nullable: true),
                SecurityStamp = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                IsExternal = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                PhoneNumber = table.Column<string>(type: "citext", maxLength: 16, nullable: true),
                PhoneNumberConfirmed = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                TwoFactorEnabled = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                LockoutEnd = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                LockoutEnabled = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                AccessFailedCount = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                ShouldChangePasswordOnNextLogin = table.Column<bool>(type: "boolean", nullable: false),
                EntityVersion = table.Column<int>(type: "integer", nullable: false),
                LastPasswordChangeTime = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                LastSignInTime = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                Leaved = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUsers", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AppFeeTypes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Calculation = table.Column<int>(type: "integer", nullable: false),
                UnitPrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                Unit = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                Note = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppFeeTypes", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AppIssueGroups",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                CaseType = table.Column<int>(type: "integer", nullable: false),
                DefaultDepartment = table.Column<int>(type: "integer", nullable: false),
                SlaMinutes = table.Column<int>(type: "integer", nullable: false),
                DefaultPriority = table.Column<int>(type: "integer", nullable: false),
                IsEmergencyByDefault = table.Column<bool>(type: "boolean", nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppIssueGroups", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AppPermissionChangeLogs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                TargetKind = table.Column<int>(type: "integer", nullable: false),
                TargetKey = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                TargetName = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                ChangeKind = table.Column<int>(type: "integer", nullable: false),
                ItemName = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                IsGranted = table.Column<bool>(type: "boolean", nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppPermissionChangeLogs", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AppPlans",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Description = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                MonthlyPrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                IsDefault = table.Column<bool>(type: "boolean", nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppPlans", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AppProjects",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Address = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppProjects", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AppUserInvitations",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Email = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                TokenHash = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                RoleNames = table.Column<string>(type: "citext", maxLength: 512, nullable: false),
                BuildingId = table.Column<Guid>(type: "uuid", nullable: true),
                ExpiresAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                Status = table.Column<int>(type: "integer", nullable: false),
                AcceptedAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                AcceptedUserId = table.Column<Guid>(type: "uuid", nullable: true),
                LastSentAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                SendCount = table.Column<int>(type: "integer", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppUserInvitations", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "AbpOrganizationUnitRoles",
            columns: table => new
            {
                RoleId = table.Column<Guid>(type: "uuid", nullable: false),
                OrganizationUnitId = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpOrganizationUnitRoles", x => new { x.OrganizationUnitId, x.RoleId });
                table.ForeignKey(
                    name: "FK_AbpOrganizationUnitRoles_AbpOrganizationUnits_OrganizationU~",
                    column: x => x.OrganizationUnitId,
                    principalTable: "AbpOrganizationUnits",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_AbpOrganizationUnitRoles_AbpRoles_RoleId",
                    column: x => x.RoleId,
                    principalTable: "AbpRoles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpRoleClaims",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                RoleId = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ClaimType = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                ClaimValue = table.Column<string>(type: "citext", maxLength: 1024, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpRoleClaims", x => x.Id);
                table.ForeignKey(
                    name: "FK_AbpRoleClaims_AbpRoles_RoleId",
                    column: x => x.RoleId,
                    principalTable: "AbpRoles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpTenantConnectionStrings",
            columns: table => new
            {
                TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                Value = table.Column<string>(type: "citext", maxLength: 1024, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpTenantConnectionStrings", x => new { x.TenantId, x.Name });
                table.ForeignKey(
                    name: "FK_AbpTenantConnectionStrings_AbpTenants_TenantId",
                    column: x => x.TenantId,
                    principalTable: "AbpTenants",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserClaims",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ClaimType = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                ClaimValue = table.Column<string>(type: "citext", maxLength: 1024, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserClaims", x => x.Id);
                table.ForeignKey(
                    name: "FK_AbpUserClaims_AbpUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AbpUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserLogins",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                LoginProvider = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ProviderKey = table.Column<string>(type: "citext", maxLength: 196, nullable: false),
                ProviderDisplayName = table.Column<string>(type: "citext", maxLength: 128, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserLogins", x => new { x.UserId, x.LoginProvider });
                table.ForeignKey(
                    name: "FK_AbpUserLogins_AbpUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AbpUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserOrganizationUnits",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                OrganizationUnitId = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserOrganizationUnits", x => new { x.OrganizationUnitId, x.UserId });
                table.ForeignKey(
                    name: "FK_AbpUserOrganizationUnits_AbpOrganizationUnits_OrganizationU~",
                    column: x => x.OrganizationUnitId,
                    principalTable: "AbpOrganizationUnits",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_AbpUserOrganizationUnits_AbpUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AbpUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserPasskeys",
            columns: table => new
            {
                CredentialId = table.Column<byte[]>(type: "bytea", maxLength: 1024, nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                Data = table.Column<string>(type: "jsonb", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserPasskeys", x => x.CredentialId);
                table.ForeignKey(
                    name: "FK_AbpUserPasskeys_AbpUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AbpUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserPasswordHistories",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                Password = table.Column<string>(type: "citext", maxLength: 256, nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserPasswordHistories", x => new { x.UserId, x.Password });
                table.ForeignKey(
                    name: "FK_AbpUserPasswordHistories_AbpUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AbpUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserRoles",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                RoleId = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserRoles", x => new { x.UserId, x.RoleId });
                table.ForeignKey(
                    name: "FK_AbpUserRoles_AbpRoles_RoleId",
                    column: x => x.RoleId,
                    principalTable: "AbpRoles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_AbpUserRoles_AbpUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AbpUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AbpUserTokens",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                LoginProvider = table.Column<string>(type: "citext", maxLength: 64, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 128, nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Value = table.Column<string>(type: "citext", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AbpUserTokens", x => new { x.UserId, x.LoginProvider, x.Name });
                table.ForeignKey(
                    name: "FK_AbpUserTokens_AbpUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AbpUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppPlanFeatures",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                PlanId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Value = table.Column<string>(type: "citext", maxLength: 50, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppPlanFeatures", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppPlanFeatures_AppPlans_PlanId",
                    column: x => x.PlanId,
                    principalTable: "AppPlans",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppTenantPlans",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                PlanId = table.Column<Guid>(type: "uuid", nullable: false),
                StartsAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                ExpiresAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                Note = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppTenantPlans", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppTenantPlans_AppPlans_PlanId",
                    column: x => x.PlanId,
                    principalTable: "AppPlans",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppBuildings",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ProjectId = table.Column<Guid>(type: "uuid", nullable: false),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Address = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                NumberOfFloors = table.Column<int>(type: "integer", nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppBuildings", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppBuildings_AppProjects_ProjectId",
                    column: x => x.ProjectId,
                    principalTable: "AppProjects",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppFloors",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                BuildingId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Level = table.Column<int>(type: "integer", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppFloors", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppFloors_AppBuildings_BuildingId",
                    column: x => x.BuildingId,
                    principalTable: "AppBuildings",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppApartments",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                BuildingId = table.Column<Guid>(type: "uuid", nullable: false),
                FloorId = table.Column<Guid>(type: "uuid", nullable: false),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Area = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                BedroomCount = table.Column<int>(type: "integer", nullable: false),
                Status = table.Column<int>(type: "integer", nullable: false),
                BicycleCards = table.Column<int>(type: "integer", nullable: false),
                CarCards = table.Column<int>(type: "integer", nullable: false),
                ElevatorCards = table.Column<int>(type: "integer", nullable: false),
                MotorbikeCards = table.Column<int>(type: "integer", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppApartments", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppApartments_AppBuildings_BuildingId",
                    column: x => x.BuildingId,
                    principalTable: "AppBuildings",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_AppApartments_AppFloors_FloorId",
                    column: x => x.FloorId,
                    principalTable: "AppFloors",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppCases",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                CaseType = table.Column<int>(type: "integer", nullable: false),
                IssueGroupId = table.Column<Guid>(type: "uuid", nullable: false),
                Content = table.Column<string>(type: "citext", maxLength: 2000, nullable: false),
                ReporterUserId = table.Column<Guid>(type: "uuid", nullable: false),
                ReporterResidentId = table.Column<Guid>(type: "uuid", nullable: true),
                ReporterApartmentId = table.Column<Guid>(type: "uuid", nullable: true),
                ReporterKind = table.Column<int>(type: "integer", nullable: false),
                AssigneeUserId = table.Column<Guid>(type: "uuid", nullable: true),
                AssignedAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                Department = table.Column<int>(type: "integer", nullable: true),
                BuildingId = table.Column<Guid>(type: "uuid", nullable: false),
                FloorId = table.Column<Guid>(type: "uuid", nullable: true),
                LocationApartmentId = table.Column<Guid>(type: "uuid", nullable: true),
                LocationText = table.Column<string>(type: "citext", maxLength: 500, nullable: false),
                ReportedAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                SlaMinutes = table.Column<int>(type: "integer", nullable: false),
                SlaDueAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                RespondedAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                Eta = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                NextUpdateAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                ResolvedAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                ClosedAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                Priority = table.Column<int>(type: "integer", nullable: false),
                Status = table.Column<int>(type: "integer", nullable: false),
                VerificationResult = table.Column<int>(type: "integer", nullable: true),
                Cause = table.Column<string>(type: "citext", maxLength: 2000, nullable: true),
                HandlingMethod = table.Column<string>(type: "citext", maxLength: 2000, nullable: true),
                FinalResult = table.Column<string>(type: "citext", maxLength: 2000, nullable: true),
                IsEmergency = table.Column<bool>(type: "boolean", nullable: false),
                EmergencyNote = table.Column<string>(type: "citext", maxLength: 2000, nullable: true),
                IsEscalated = table.Column<bool>(type: "boolean", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppCases", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppCases_AppApartments_LocationApartmentId",
                    column: x => x.LocationApartmentId,
                    principalTable: "AppApartments",
                    principalColumn: "Id");
                table.ForeignKey(
                    name: "FK_AppCases_AppBuildings_BuildingId",
                    column: x => x.BuildingId,
                    principalTable: "AppBuildings",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_AppCases_AppFloors_FloorId",
                    column: x => x.FloorId,
                    principalTable: "AppFloors",
                    principalColumn: "Id");
                table.ForeignKey(
                    name: "FK_AppCases_AppIssueGroups_IssueGroupId",
                    column: x => x.IssueGroupId,
                    principalTable: "AppIssueGroups",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppInvoices",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                BuildingId = table.Column<Guid>(type: "uuid", nullable: false),
                ApartmentId = table.Column<Guid>(type: "uuid", nullable: false),
                Code = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                PeriodYear = table.Column<int>(type: "integer", nullable: false),
                PeriodMonth = table.Column<int>(type: "integer", nullable: false),
                IssueDate = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                DueDate = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                TotalAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                PaidAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                Status = table.Column<int>(type: "integer", nullable: false),
                Note = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppInvoices", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppInvoices_AppApartments_ApartmentId",
                    column: x => x.ApartmentId,
                    principalTable: "AppApartments",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_AppInvoices_AppBuildings_BuildingId",
                    column: x => x.BuildingId,
                    principalTable: "AppBuildings",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppPets",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ApartmentId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Species = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Breed = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                Color = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                VaccinatedAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                Note = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppPets", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppPets_AppApartments_ApartmentId",
                    column: x => x.ApartmentId,
                    principalTable: "AppApartments",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppResidents",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ApartmentId = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: true),
                FullName = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Phone = table.Column<string>(type: "citext", maxLength: 30, nullable: true),
                Email = table.Column<string>(type: "citext", maxLength: 200, nullable: true),
                IdentityNumber = table.Column<string>(type: "citext", maxLength: 30, nullable: true),
                DateOfBirth = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                Gender = table.Column<int>(type: "integer", nullable: false),
                Type = table.Column<int>(type: "integer", nullable: false),
                RelationshipToOwner = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                IsPrimaryContact = table.Column<bool>(type: "boolean", nullable: false),
                MovedInAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                MovedOutAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                Note = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppResidents", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppResidents_AppApartments_ApartmentId",
                    column: x => x.ApartmentId,
                    principalTable: "AppApartments",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "AppCaseAttachments",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                CaseId = table.Column<Guid>(type: "uuid", nullable: false),
                Kind = table.Column<int>(type: "integer", nullable: false),
                FileName = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                ContentType = table.Column<string>(type: "citext", maxLength: 50, nullable: false),
                Size = table.Column<long>(type: "bigint", nullable: false),
                BlobName = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppCaseAttachments", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppCaseAttachments_AppCases_CaseId",
                    column: x => x.CaseId,
                    principalTable: "AppCases",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppCaseEtaChanges",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                CaseId = table.Column<Guid>(type: "uuid", nullable: false),
                PreviousEta = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                NewEta = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                Reason = table.Column<string>(type: "citext", maxLength: 2000, nullable: false),
                CurrentSituation = table.Column<string>(type: "citext", maxLength: 2000, nullable: true),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppCaseEtaChanges", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppCaseEtaChanges_AppCases_CaseId",
                    column: x => x.CaseId,
                    principalTable: "AppCases",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppCaseNotes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                CaseId = table.Column<Guid>(type: "uuid", nullable: false),
                AuthorUserId = table.Column<Guid>(type: "uuid", nullable: true),
                IsInternal = table.Column<bool>(type: "boolean", nullable: false),
                Content = table.Column<string>(type: "citext", maxLength: 2000, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppCaseNotes", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppCaseNotes_AppCases_CaseId",
                    column: x => x.CaseId,
                    principalTable: "AppCases",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppCaseTimelineEntries",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                CaseId = table.Column<Guid>(type: "uuid", nullable: false),
                EventType = table.Column<int>(type: "integer", nullable: false),
                At = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                ActorUserId = table.Column<Guid>(type: "uuid", nullable: true),
                FromStatus = table.Column<int>(type: "integer", nullable: true),
                ToStatus = table.Column<int>(type: "integer", nullable: true),
                Detail = table.Column<string>(type: "citext", maxLength: 2000, nullable: true),
                IsPublic = table.Column<bool>(type: "boolean", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppCaseTimelineEntries", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppCaseTimelineEntries_AppCases_CaseId",
                    column: x => x.CaseId,
                    principalTable: "AppCases",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppInvoiceItems",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                InvoiceId = table.Column<Guid>(type: "uuid", nullable: false),
                FeeTypeId = table.Column<Guid>(type: "uuid", nullable: false),
                Description = table.Column<string>(type: "citext", maxLength: 200, nullable: false),
                Quantity = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                UnitPrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppInvoiceItems", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppInvoiceItems_AppFeeTypes_FeeTypeId",
                    column: x => x.FeeTypeId,
                    principalTable: "AppFeeTypes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_AppInvoiceItems_AppInvoices_InvoiceId",
                    column: x => x.InvoiceId,
                    principalTable: "AppInvoices",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppPayments",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                InvoiceId = table.Column<Guid>(type: "uuid", nullable: false),
                Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                PaidAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                Method = table.Column<int>(type: "integer", nullable: false),
                Reference = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                Note = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppPayments", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppPayments_AppInvoices_InvoiceId",
                    column: x => x.InvoiceId,
                    principalTable: "AppInvoices",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "AppVehicles",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                TenantId = table.Column<Guid>(type: "uuid", nullable: true),
                ApartmentId = table.Column<Guid>(type: "uuid", nullable: false),
                ResidentId = table.Column<Guid>(type: "uuid", nullable: true),
                OwnerName = table.Column<string>(type: "citext", maxLength: 200, nullable: true),
                PlateNumber = table.Column<string>(type: "citext", maxLength: 20, nullable: false),
                Type = table.Column<int>(type: "integer", nullable: false),
                Brand = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                Color = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                CardNumber = table.Column<string>(type: "citext", maxLength: 50, nullable: true),
                RegisteredAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                ExpiredAt = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                Note = table.Column<string>(type: "citext", maxLength: 500, nullable: true),
                ExtraProperties = table.Column<string>(type: "text", nullable: false),
                ConcurrencyStamp = table.Column<string>(type: "citext", maxLength: 40, nullable: false),
                CreationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                CreatorId = table.Column<Guid>(type: "uuid", nullable: true),
                LastModificationTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                LastModifierId = table.Column<Guid>(type: "uuid", nullable: true),
                IsDeleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                DeleterId = table.Column<Guid>(type: "uuid", nullable: true),
                DeletionTime = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AppVehicles", x => x.Id);
                table.ForeignKey(
                    name: "FK_AppVehicles_AppApartments_ApartmentId",
                    column: x => x.ApartmentId,
                    principalTable: "AppApartments",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_AppVehicles_AppResidents_ResidentId",
                    column: x => x.ResidentId,
                    principalTable: "AppResidents",
                    principalColumn: "Id");
            });

        migrationBuilder.CreateIndex(
            name: "IX_AbpFeatureGroups_Name",
            table: "AbpFeatureGroups",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpFeatures_GroupName",
            table: "AbpFeatures",
            column: "GroupName");

        migrationBuilder.CreateIndex(
            name: "IX_AbpFeatures_Name",
            table: "AbpFeatures",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpFeatureValues_Name_ProviderName_ProviderKey",
            table: "AbpFeatureValues",
            columns: new[] { "Name", "ProviderName", "ProviderKey" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpLinkUsers_SourceUserId_SourceTenantId_TargetUserId_Targe~",
            table: "AbpLinkUsers",
            columns: new[] { "SourceUserId", "SourceTenantId", "TargetUserId", "TargetTenantId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpOrganizationUnitRoles_RoleId_OrganizationUnitId",
            table: "AbpOrganizationUnitRoles",
            columns: new[] { "RoleId", "OrganizationUnitId" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpOrganizationUnits_Code",
            table: "AbpOrganizationUnits",
            column: "Code");

        migrationBuilder.CreateIndex(
            name: "IX_AbpOrganizationUnits_ParentId",
            table: "AbpOrganizationUnits",
            column: "ParentId");

        migrationBuilder.CreateIndex(
            name: "IX_AbpPermissionGrants_TenantId_Name_ProviderName_ProviderKey",
            table: "AbpPermissionGrants",
            columns: new[] { "TenantId", "Name", "ProviderName", "ProviderKey" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpPermissionGroups_Name",
            table: "AbpPermissionGroups",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpPermissions_GroupName",
            table: "AbpPermissions",
            column: "GroupName");

        migrationBuilder.CreateIndex(
            name: "IX_AbpPermissions_ResourceName_Name",
            table: "AbpPermissions",
            columns: new[] { "ResourceName", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpResourcePermissionGrants_TenantId_Name_ResourceName_Reso~",
            table: "AbpResourcePermissionGrants",
            columns: new[] { "TenantId", "Name", "ResourceName", "ResourceKey", "ProviderName", "ProviderKey" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpRoleClaims_RoleId",
            table: "AbpRoleClaims",
            column: "RoleId");

        migrationBuilder.CreateIndex(
            name: "IX_AbpRoles_NormalizedName",
            table: "AbpRoles",
            column: "NormalizedName");

        migrationBuilder.CreateIndex(
            name: "IX_AbpSecurityLogs_TenantId_Action",
            table: "AbpSecurityLogs",
            columns: new[] { "TenantId", "Action" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpSecurityLogs_TenantId_ApplicationName",
            table: "AbpSecurityLogs",
            columns: new[] { "TenantId", "ApplicationName" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpSecurityLogs_TenantId_Identity",
            table: "AbpSecurityLogs",
            columns: new[] { "TenantId", "Identity" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpSecurityLogs_TenantId_UserId",
            table: "AbpSecurityLogs",
            columns: new[] { "TenantId", "UserId" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpSessions_Device",
            table: "AbpSessions",
            column: "Device");

        migrationBuilder.CreateIndex(
            name: "IX_AbpSessions_SessionId",
            table: "AbpSessions",
            column: "SessionId");

        migrationBuilder.CreateIndex(
            name: "IX_AbpSessions_TenantId_UserId",
            table: "AbpSessions",
            columns: new[] { "TenantId", "UserId" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpSettingDefinitions_Name",
            table: "AbpSettingDefinitions",
            column: "Name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpSettings_Name_ProviderName_ProviderKey",
            table: "AbpSettings",
            columns: new[] { "Name", "ProviderName", "ProviderKey" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AbpTenants_Name",
            table: "AbpTenants",
            column: "Name");

        migrationBuilder.CreateIndex(
            name: "IX_AbpTenants_NormalizedName",
            table: "AbpTenants",
            column: "NormalizedName");

        migrationBuilder.CreateIndex(
            name: "IX_AbpUserClaims_UserId",
            table: "AbpUserClaims",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_AbpUserLogins_LoginProvider_ProviderKey",
            table: "AbpUserLogins",
            columns: new[] { "LoginProvider", "ProviderKey" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpUserOrganizationUnits_UserId_OrganizationUnitId",
            table: "AbpUserOrganizationUnits",
            columns: new[] { "UserId", "OrganizationUnitId" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpUserPasskeys_UserId",
            table: "AbpUserPasskeys",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_AbpUserRoles_RoleId_UserId",
            table: "AbpUserRoles",
            columns: new[] { "RoleId", "UserId" });

        migrationBuilder.CreateIndex(
            name: "IX_AbpUsers_Email",
            table: "AbpUsers",
            column: "Email");

        migrationBuilder.CreateIndex(
            name: "IX_AbpUsers_NormalizedEmail",
            table: "AbpUsers",
            column: "NormalizedEmail");

        migrationBuilder.CreateIndex(
            name: "IX_AbpUsers_NormalizedUserName",
            table: "AbpUsers",
            column: "NormalizedUserName");

        migrationBuilder.CreateIndex(
            name: "IX_AbpUsers_UserName",
            table: "AbpUsers",
            column: "UserName");

        migrationBuilder.CreateIndex(
            name: "IX_AppApartments_BuildingId_Code",
            table: "AppApartments",
            columns: new[] { "BuildingId", "Code" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppApartments_FloorId",
            table: "AppApartments",
            column: "FloorId");

        migrationBuilder.CreateIndex(
            name: "IX_AppBuildings_ProjectId",
            table: "AppBuildings",
            column: "ProjectId");

        migrationBuilder.CreateIndex(
            name: "IX_AppBuildings_TenantId_Code",
            table: "AppBuildings",
            columns: new[] { "TenantId", "Code" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppCaseAttachments_CaseId",
            table: "AppCaseAttachments",
            column: "CaseId");

        migrationBuilder.CreateIndex(
            name: "IX_AppCaseEtaChanges_CaseId",
            table: "AppCaseEtaChanges",
            column: "CaseId");

        migrationBuilder.CreateIndex(
            name: "IX_AppCaseNotes_CaseId_IsInternal",
            table: "AppCaseNotes",
            columns: new[] { "CaseId", "IsInternal" });

        migrationBuilder.CreateIndex(
            name: "IX_AppCases_AssigneeUserId",
            table: "AppCases",
            column: "AssigneeUserId");

        migrationBuilder.CreateIndex(
            name: "IX_AppCases_BuildingId_Status",
            table: "AppCases",
            columns: new[] { "BuildingId", "Status" });

        migrationBuilder.CreateIndex(
            name: "IX_AppCases_FloorId",
            table: "AppCases",
            column: "FloorId");

        migrationBuilder.CreateIndex(
            name: "IX_AppCases_IssueGroupId",
            table: "AppCases",
            column: "IssueGroupId");

        migrationBuilder.CreateIndex(
            name: "IX_AppCases_LocationApartmentId",
            table: "AppCases",
            column: "LocationApartmentId");

        migrationBuilder.CreateIndex(
            name: "IX_AppCases_TenantId_Code",
            table: "AppCases",
            columns: new[] { "TenantId", "Code" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppCases_TenantId_ReporterUserId",
            table: "AppCases",
            columns: new[] { "TenantId", "ReporterUserId" });

        migrationBuilder.CreateIndex(
            name: "IX_AppCaseTimelineEntries_CaseId_At",
            table: "AppCaseTimelineEntries",
            columns: new[] { "CaseId", "At" });

        migrationBuilder.CreateIndex(
            name: "IX_AppFeeTypes_TenantId_Code",
            table: "AppFeeTypes",
            columns: new[] { "TenantId", "Code" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppFloors_BuildingId_Level",
            table: "AppFloors",
            columns: new[] { "BuildingId", "Level" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppInvoiceItems_FeeTypeId",
            table: "AppInvoiceItems",
            column: "FeeTypeId");

        migrationBuilder.CreateIndex(
            name: "IX_AppInvoiceItems_InvoiceId",
            table: "AppInvoiceItems",
            column: "InvoiceId");

        migrationBuilder.CreateIndex(
            name: "IX_AppInvoices_ApartmentId_PeriodYear_PeriodMonth",
            table: "AppInvoices",
            columns: new[] { "ApartmentId", "PeriodYear", "PeriodMonth" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppInvoices_BuildingId_Status",
            table: "AppInvoices",
            columns: new[] { "BuildingId", "Status" });

        migrationBuilder.CreateIndex(
            name: "IX_AppIssueGroups_TenantId_Code",
            table: "AppIssueGroups",
            columns: new[] { "TenantId", "Code" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppPayments_InvoiceId",
            table: "AppPayments",
            column: "InvoiceId");

        migrationBuilder.CreateIndex(
            name: "IX_AppPermissionChangeLogs_TenantId_CreationTime",
            table: "AppPermissionChangeLogs",
            columns: new[] { "TenantId", "CreationTime" });

        migrationBuilder.CreateIndex(
            name: "IX_AppPermissionChangeLogs_TenantId_TargetKey",
            table: "AppPermissionChangeLogs",
            columns: new[] { "TenantId", "TargetKey" });

        migrationBuilder.CreateIndex(
            name: "IX_AppPets_ApartmentId",
            table: "AppPets",
            column: "ApartmentId");

        migrationBuilder.CreateIndex(
            name: "IX_AppPlanFeatures_PlanId_Name",
            table: "AppPlanFeatures",
            columns: new[] { "PlanId", "Name" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_AppPlans_Code",
            table: "AppPlans",
            column: "Code",
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppProjects_TenantId_Code",
            table: "AppProjects",
            columns: new[] { "TenantId", "Code" },
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppResidents_ApartmentId",
            table: "AppResidents",
            column: "ApartmentId");

        migrationBuilder.CreateIndex(
            name: "IX_AppResidents_TenantId_Phone",
            table: "AppResidents",
            columns: new[] { "TenantId", "Phone" });

        migrationBuilder.CreateIndex(
            name: "IX_AppResidents_UserId",
            table: "AppResidents",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_AppTenantPlans_PlanId",
            table: "AppTenantPlans",
            column: "PlanId");

        migrationBuilder.CreateIndex(
            name: "IX_AppTenantPlans_TenantId",
            table: "AppTenantPlans",
            column: "TenantId",
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppUserInvitations_TenantId_Email_Status",
            table: "AppUserInvitations",
            columns: new[] { "TenantId", "Email", "Status" });

        migrationBuilder.CreateIndex(
            name: "IX_AppUserInvitations_TokenHash",
            table: "AppUserInvitations",
            column: "TokenHash",
            unique: true,
            filter: "\"IsDeleted\" = false");

        migrationBuilder.CreateIndex(
            name: "IX_AppVehicles_ApartmentId",
            table: "AppVehicles",
            column: "ApartmentId");

        migrationBuilder.CreateIndex(
            name: "IX_AppVehicles_ResidentId",
            table: "AppVehicles",
            column: "ResidentId");

        migrationBuilder.CreateIndex(
            name: "IX_AppVehicles_TenantId_PlateNumber",
            table: "AppVehicles",
            columns: new[] { "TenantId", "PlateNumber" },
            unique: true,
            filter: "\"IsDeleted\" = false");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "AbpClaimTypes");

        migrationBuilder.DropTable(
            name: "AbpFeatureGroups");

        migrationBuilder.DropTable(
            name: "AbpFeatures");

        migrationBuilder.DropTable(
            name: "AbpFeatureValues");

        migrationBuilder.DropTable(
            name: "AbpLinkUsers");

        migrationBuilder.DropTable(
            name: "AbpOrganizationUnitRoles");

        migrationBuilder.DropTable(
            name: "AbpPermissionGrants");

        migrationBuilder.DropTable(
            name: "AbpPermissionGroups");

        migrationBuilder.DropTable(
            name: "AbpPermissions");

        migrationBuilder.DropTable(
            name: "AbpResourcePermissionGrants");

        migrationBuilder.DropTable(
            name: "AbpRoleClaims");

        migrationBuilder.DropTable(
            name: "AbpSecurityLogs");

        migrationBuilder.DropTable(
            name: "AbpSessions");

        migrationBuilder.DropTable(
            name: "AbpSettingDefinitions");

        migrationBuilder.DropTable(
            name: "AbpSettings");

        migrationBuilder.DropTable(
            name: "AbpTenantConnectionStrings");

        migrationBuilder.DropTable(
            name: "AbpUserClaims");

        migrationBuilder.DropTable(
            name: "AbpUserDelegations");

        migrationBuilder.DropTable(
            name: "AbpUserLogins");

        migrationBuilder.DropTable(
            name: "AbpUserOrganizationUnits");

        migrationBuilder.DropTable(
            name: "AbpUserPasskeys");

        migrationBuilder.DropTable(
            name: "AbpUserPasswordHistories");

        migrationBuilder.DropTable(
            name: "AbpUserRoles");

        migrationBuilder.DropTable(
            name: "AbpUserTokens");

        migrationBuilder.DropTable(
            name: "AppCaseAttachments");

        migrationBuilder.DropTable(
            name: "AppCaseEtaChanges");

        migrationBuilder.DropTable(
            name: "AppCaseNotes");

        migrationBuilder.DropTable(
            name: "AppCaseTimelineEntries");

        migrationBuilder.DropTable(
            name: "AppInvoiceItems");

        migrationBuilder.DropTable(
            name: "AppPayments");

        migrationBuilder.DropTable(
            name: "AppPermissionChangeLogs");

        migrationBuilder.DropTable(
            name: "AppPets");

        migrationBuilder.DropTable(
            name: "AppPlanFeatures");

        migrationBuilder.DropTable(
            name: "AppTenantPlans");

        migrationBuilder.DropTable(
            name: "AppUserInvitations");

        migrationBuilder.DropTable(
            name: "AppVehicles");

        migrationBuilder.DropTable(
            name: "AbpTenants");

        migrationBuilder.DropTable(
            name: "AbpOrganizationUnits");

        migrationBuilder.DropTable(
            name: "AbpRoles");

        migrationBuilder.DropTable(
            name: "AbpUsers");

        migrationBuilder.DropTable(
            name: "AppCases");

        migrationBuilder.DropTable(
            name: "AppFeeTypes");

        migrationBuilder.DropTable(
            name: "AppInvoices");

        migrationBuilder.DropTable(
            name: "AppPlans");

        migrationBuilder.DropTable(
            name: "AppResidents");

        migrationBuilder.DropTable(
            name: "AppIssueGroups");

        migrationBuilder.DropTable(
            name: "AppApartments");

        migrationBuilder.DropTable(
            name: "AppFloors");

        migrationBuilder.DropTable(
            name: "AppBuildings");

        migrationBuilder.DropTable(
            name: "AppProjects");
    }
}
