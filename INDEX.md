# INDEX.md — Bản đồ mã nguồn VBuilding

Chỉ mục để tra nhanh "chức năng X nằm ở file nào". Quy ước code và lệnh chạy ở [CLAUDE.md](./CLAUDE.md).

Cập nhật lần cuối: 2026-09-01 · Backend ABP 10.5 / .NET 10 · Frontend React 18 + Vite 5.

---

## Mục lục

- [0. Cây thư mục](#0-cây-thư-mục)
- [1. Backend — VBuilding.Domain](#1-backend--vbuildingdomain)
- [2. Backend — VBuilding.Application](#2-backend--vbuildingapplication)
- [3. Backend — VBuilding.EntityFrameworkCore](#3-backend--vbuildingentityframeworkcore)
- [4. Backend — VBuilding.HttpApi.Host](#4-backend--vbuildinghttpapihost)
- [5. Backend — VBuilding.DbMigrator](#5-backend--vbuildingdbmigrator)
- [6. Bảng entity & enum](#6-bảng-entity--enum)
- [7. Bảng AppService & permission](#7-bảng-appservice--permission)
- [8. Frontend — cấu trúc](#8-frontend--cấu-trúc)
- [9. Bảng route & menu frontend](#9-bảng-route--menu-frontend)
- [10. Tra ngược: nghiệp vụ → file](#10-tra-ngược-nghiệp-vụ--file)

---

## 0. Cây thư mục

```
VBuilding/
├─ CLAUDE.md, INDEX.md, README.md, DEPLOY.md, .gitignore
├─ docker-compose.yml, .env.example   stack một máy (VPS)
├─ render.yaml         Render Blueprint — bản deploy thử free (DEPLOY.md mục D)
├─ .github/workflows/   ci.yml, cd.yml, release.yml
├─ backend/
│  ├─ VBuilding.sln, common.props, Dockerfile, .dockerignore, NuGet.Config, .editorconfig
│  ├─ src/
│  │  ├─ VBuilding.Domain/               entity, enum, domain manager, permission, setting, i18n, seeder
│  │  ├─ VBuilding.Application/          AppService, DTO, AutoMapper, Excel import/export
│  │  ├─ VBuilding.EntityFrameworkCore/  DbContext, migrations
│  │  ├─ VBuilding.HttpApi.Host/         Program, module host, JWT, CORS, Swagger, controller thủ công
│  │  └─ VBuilding.DbMigrator/           console migrate + seed
│  └─ test/                              (rỗng — chưa có project test)
└─ frontend/
   ├─ package.json, package-lock.json, vite.config.js, index.html
   ├─ eslint.config.js, .prettierrc.json, .prettierignore
   ├─ scripts/generate-api-types.mjs   npm run gen:api → src/api/schema.d.ts
   ├─ Dockerfile, .dockerignore, nginx.conf
   ├─ .env.example        (.env là file local, đã gitignore)
   └─ src/
      ├─ api/         client.js + enums/permissions + resources/*  (barrel: index.js) + schema.d.ts (sinh tự động)
      ├─ components/  15 component dùng chung
      ├─ context/     AuthContext
      ├─ hooks/       usePagedList, useLookup, useNotice, useConfirm
      ├─ i18n/        index.js + locales/{vi,en}.json
      ├─ pages/       15 *Page.jsx + fees/ (8 file) + roles/ (5 file)
      ├─ theme/       ThemeSettingsContext, buildTheme
      └─ utils/       format.js
```

Bỏ qua khi tìm kiếm: `backend/**/bin`, `backend/**/obj`, `frontend/node_modules`.

---

## 1. Backend — VBuilding.Domain

Đường dẫn tính từ `backend/src/VBuilding.Domain/`.

### Hạ tầng module

| File | Vai trò |
|---|---|
| `VBuildingDomainModule.cs` | Module ABP domain: bật multi-tenancy, Clock UTC, đăng ký ngôn ngữ vi/en, map namespace mã lỗi |
| `VBuildingConsts.cs` | `DbTablePrefix = "App"`, `DbSchema = null`, tài khoản admin mặc định, `MaxLengths`, hằng `Invitations` (7/90 ngày, tối đa 50 email) |
| `VBuildingDomainErrorCodes.cs` | Hằng mã lỗi nghiệp vụ `VBuilding:*` |
| `VBuildingModuleExtensionConfigurator.cs` | Thêm extra property `LastLoginTime` cho `IdentityUser`; chứa `VBuildingUserExtensions` |
| `Localization/VBuildingResource.cs` | Lớp resource localization (`[LocalizationResourceName("VBuilding")]`) |
| `Localization/VBuilding/vi.json`, `en.json` | Chuỗi hiển thị: tên permission, message lỗi, header Excel |
| `Permissions/VBuildingPermissions.cs` | Cây tên permission + `VBuildingRoles` (admin/manager/board/staff/investor/partner/resident; `SeatFree` = resident/investor/partner không chiếm ghế gói) + `PermissionHistory.Default` |
| `Permissions/PermissionChangeLog.cs` | Lịch sử phân quyền — chỉ ghi thêm: ai (CreatorId) cấp/thu quyền hoặc vai trò gì cho role/user nào, lúc nào. Enum `PermissionTargetKind`, `PermissionChangeKind` |
| `Settings/VBuildingSettings.cs` | Tên setting `VBuilding.Ui.*` + setting invitation + `Defaults` |
| `Settings/VBuildingSettingDefinitionProvider.cs` | Khai báo setting cho ABP (setting UI visible-to-client, setting invitation thì không) |

### Dữ liệu & migrate

| File | Vai trò |
|---|---|
| `Data/IVBuildingDbSchemaMigrator.cs` | Interface migrate schema — giữ domain độc lập EF |
| `Data/VBuildingDbMigrationService.cs` | Migrate host rồi từng tenant, sau đó gọi `IDataSeeder` |
| `Data/VBuildingDataSeederContributor.cs` | Seed role + permission mặc định, 4 fee type, và dữ liệu demo (Block A: 3 tầng × 4 căn, 5 cư dân, 2 xe, 1 thú nuôi, 6 kỳ hoá đơn, 8 ticket) |

### Entity & domain service

| File | Vai trò |
|---|---|
| `Buildings/Project.cs` | Entity dự án — cấp trên toà nhà; `Code` unique theo tenant |
| `Buildings/Building.cs` | Entity toà nhà (`ProjectId` bắt buộc, `MoveToProject`) |
| `Buildings/Floor.cs` | Entity tầng |
| `Buildings/Apartment.cs` | Entity căn hộ + `SyncStatus`, `MoveToFloor`, `SetCards`; `IsOccupied` = mọi trạng thái khác `Vacant` |
| `Buildings/IssuedCards.cs` | Value object số thẻ đã cấp cho căn hộ (thang máy / ô tô / xe máy / xe đạp), tối đa 100 mỗi loại |
| `Buildings/ApartmentStatus.cs` | Enum trạng thái căn hộ — UI đọc thành 2 nhóm: Trống, hoặc Đang ở (Chủ sở hữu ở / Cho thuê / Sửa chữa) |
| `Buildings/ProjectManager.cs` | Mã dự án unique theo tenant (`CreateAsync`, `ChangeCodeAsync`), `EnsureCanDeleteAsync` (chặn khi còn toà nhà), `GetAssignableAsync` (dự án ngừng hoạt động không nhận toà nhà mới) |
| `Buildings/ApartmentManager.cs` | Unique mã căn hộ trong toà, unique level tầng; `CreateFloorAsync`, `CreateApartmentAsync`, `ChangeCodeAsync` |
| `Residents/Resident.cs` | Entity cư dân + `LinkUser` |
| `Residents/ResidentType.cs` | Enum `ResidentType` và `Gender` |
| `Residents/ResidentManager.cs` | Đúng 1 primary contact/căn hộ; `SyncApartmentStatusAsync` cập nhật Vacant/Occupied/Renting |
| `Vehicles/Vehicle.cs` | Entity phương tiện + enum `VehicleType` + `NormalizePlateNumber`; `OwnerName` nhập tay khi chủ xe không phải cư dân (bị xoá khi chọn `ResidentId`) |
| `Vehicles/VehicleManager.cs` | Biển số unique theo tenant, chủ xe phải thuộc đúng căn hộ |
| `Pets/Pet.cs` | Entity thú nuôi |
| `Billing/FeeType.cs` | Entity loại phí + enum `FeeCalculation` |
| `Billing/Invoice.cs` | Aggregate hoá đơn + entity con `InvoiceItem` + enum `InvoiceStatus` |
| `Billing/Payment.cs` | Entity thanh toán + enum `PaymentMethod` |
| `Billing/InvoiceManager.cs` | `GenerateForPeriodAsync` (bỏ qua căn đã có hoá đơn → chạy lại an toàn), `AddPaymentAsync`, `RemovePaymentAsync`, `RefreshOverdueAsync` |
| `Maintenance/MaintenanceRequest.cs` | Aggregate ticket + `MaintenanceComment` + 3 enum (Category/Priority/Status) |
| `Maintenance/MaintenanceManager.cs` | Sinh mã `MT-{BuildingCode}-{yyMM}-{seq}`, tính DueDate theo SLA của priority |
| `Cases/CaseCode.cs` | Định dạng mã vụ việc `#yymmdd-xxx` theo ngày giờ Việt Nam (UTC+7); `CaseManager.GenerateCodeAsync` lấy số lớn nhất trong ngày (kể cả dòng xoá mềm) rồi +1 |
| `Invitations/UserInvitation.cs` | Entity lời mời + enum `InvitationStatus` |
| `Invitations/InvitationManager.cs` | Sinh/hash token (SHA-256), `CreateAsync`, `ResendAsync`, `FindByTokenAsync` (tắt filter tenant) |
| `Invitations/InvitationEmailSender.cs` | `IInvitationEmailSender` + implementation gửi email HTML, link `{ClientUrl}/accept-invite?token=` |
| `Plans/Plan.cs` | Aggregate gói dịch vụ + entity con `PlanFeature` |
| `Plans/TenantPlan.cs` | Đăng ký của một workspace: gói, ngày bắt đầu, `ExpiresAt`, `IsActiveAt` |
| `Plans/PlanManager.cs` | `AssignAsync`, `ApplyAsync` (ghi feature xuống tenant), `GetCurrentPlanAsync`, `GetDefaultPlanAsync`, `EnsureCodeIsFreeAsync` |
| `Features/VBuildingFeatures.cs` | Tên feature + `FreeTier` (nguồn duy nhất của các con số gói FREE) |
| `Features/VBuildingFeatureDefinitionProvider.cs` | Khai báo feature cho ABP; mặc định lấy từ `VBuildingFeatures.FreeTier` |
| `Features/PlanLimitChecker.cs` | `CheckLimitAsync` / `GetLimitAsync` (bắt buộc truyền `fallback`), `CheckEnabledAsync`, `GetValueAsync` |

---

## 2. Backend — VBuilding.Application

Đường dẫn tính từ `backend/src/VBuilding.Application/`.

| File | Vai trò |
|---|---|
| `VBuildingApplicationModule.cs` | Module ABP application; cấu hình AutoMapper `validate: true` |
| `VBuildingAppService.cs` | Base class chung cho mọi AppService |
| `VBuildingApplicationAutoMapperProfile.cs` | Mapping entity → DTO (Building, Apartment, Resident, Vehicle, Pet, FeeType, Invoice, Maintenance) |
| `Permissions/VBuildingPermissionDefinitionProvider.cs` | Khai báo cây permission cho màn hình phân quyền |
| `Permissions/PermissionChangeLogger.cs` | Ghi dòng lịch sử phân quyền (quyền hoặc vai trò) |
| `Permissions/LoggedPermissionAppService.cs` | Thay `PermissionAppService` của ABP (`ReplaceServices`): sau khi lưu, ghi lịch sử cho quyền thực sự đổi |
| `Permissions/PermissionChangeLogAppService.cs` | `GetListAsync` lịch sử phân quyền, lọc theo role/user, tìm theo tên; sau `PermissionHistory.Default` |
| `Identity/LoggedIdentityUserAppService.cs` | Thay `IdentityUserAppService` của ABP: ghi lịch sử khi gán/bỏ vai trò (`CreateAsync`, `UpdateAsync`, `UpdateRolesAsync`) |
| `Permissions/VBuildingSettingOverrideProvider.cs` | Tắt self-registration của ABP Account |
| `Buildings/ProjectAppService.cs` | CRUD dự án kèm số toà nhà / căn hộ (cả ở `GetAsync`/`UpdateAsync`); luật nghiệp vụ nằm ở `ProjectManager` |
| `Buildings/BuildingAppService.cs` | CRUD toà nhà (lọc `?projectId=`, trả `ProjectName`) |
| `Buildings/FloorAppService.cs` | CRUD tầng + `GenerateAsync` sinh hàng loạt tầng/căn hộ |
| `Buildings/ApartmentAppService.cs` | CRUD căn hộ, lookup, chi tiết kèm cư dân/xe/thú nuôi; cư dân chỉ thấy căn của mình |
| `Buildings/Dtos/ProjectDtos.cs` | `ProjectDto` (BuildingCount, ApartmentCount), `CreateUpdateProjectDto` |
| `Buildings/Dtos/BuildingDtos.cs` | `BuildingDto` (ProjectId, ProjectName), `CreateUpdateBuildingDto` (ProjectId bắt buộc), `FloorDto`, `CreateUpdateFloorDto`, `GenerateFloorsDto`, `GenerateFloorsResultDto` |
| `Buildings/Dtos/ApartmentDtos.cs` | `ApartmentDto`, `ApartmentDetailDto`, `ApartmentLookupDto`, `CreateUpdateApartmentDto`, `GetApartmentListDto`, `PetDto` |
| `Residents/ResidentAppService.cs` | CRUD cư dân + `CreateAccountAsync` tạo tài khoản portal |
| `Residents/Dtos/ResidentDtos.cs` | `ResidentDto`, `CreateUpdateResidentDto`, `GetResidentListDto`, `CreateResidentAccountDto` |
| `Vehicles/VehicleAppService.cs` | CRUD xe + `GetByPlateNumberAsync` |
| `Vehicles/Dtos/VehicleDtos.cs` | `VehicleDto`, `CreateUpdateVehicleDto`, `GetVehicleListDto` |
| `Billing/FeeTypeAppService.cs` | CRUD loại phí (chặn xoá khi đang dùng) |
| `Billing/InvoiceAppService.cs` | List/summary/detail/generate/thu tiền/huỷ/xoá/refresh quá hạn |
| `Billing/Dtos/FeeTypeDtos.cs` | `FeeTypeDto`, `CreateUpdateFeeTypeDto` |
| `Billing/Dtos/InvoiceDtos.cs` | `InvoiceDto`, `InvoiceItemDto`, `PaymentDto`, `InvoiceDetailDto`, `GetInvoiceListDto`, `InvoiceSummaryDto`, `GenerateInvoicesDto`, `GenerateInvoicesResultDto`, `RecordPaymentDto` |
| `Maintenance/MaintenanceAppService.cs` | List, gom theo tầng, summary, CRUD, assign, đổi trạng thái, comment |
| `Maintenance/Dtos/MaintenanceDtos.cs` | 11 DTO ticket (xem trong file) |
| `Invitations/InvitationAppService.cs` | List, gửi hàng loạt, gửi lại, thu hồi, xoá, `GetByTokenAsync`/`AcceptAsync` (`[AllowAnonymous]`) |
| `Invitations/Dtos/InvitationDtos.cs` | `InvitationDto`, `GetInvitationListInput`, `CreateInvitationsDto`, `InvitationResultDto`, `InvitationFailureDto`, `InvitationPreviewDto`, `AcceptInvitationDto` |
| `Imports/ImportAppService.cs` | Import Excel căn hộ/cư dân + sinh file mẫu (ClosedXML). `[RemoteService(false)]` |
| `Imports/Dtos/ImportResultDto.cs` | `ImportRowErrorDto`, `ImportResultDto` |
| `Reports/ReportAppService.cs` | `GetOverviewAsync` + `BuildExcelAsync` (workbook 3 sheet) |
| `Reports/Dtos/ReportDtos.cs` | `ReportFilterDto`, `MonthlyRevenueDto`, `RevenueByFeeTypeDto`, `BuildingRevenueDto`, `MaintenanceReportDto`, `ReportOverviewDto` |
| `Cases/IssueGroupNameLocalizer.cs` | Dịch tên nhóm vấn đề có sẵn theo ngôn ngữ người xem (key `IssueGroup:{Code}`); tên đã được BQL đổi thì giữ nguyên. Dùng trong `CaseDtoMapper` và `IssueGroupAppService` |
| `Preferences/UserPreferenceAppService.cs` | Đọc/ghi/reset tuỳ chọn giao diện của user hiện tại |
| `Preferences/Dtos/UserPreferenceDto.cs` | DTO tuỳ chọn UI có DataAnnotations |
| `Plans/PlanAppService.cs` | CRUD gói dịch vụ (host), danh sách đăng ký, gán gói, `GetMyUsageAsync` cho tenant. `GetListAsync`/`GetAsync` nằm sau `Plans.ViewCatalogue` (host-only) |
| `Plans/PlanUsageReader.cs` | Dựng `PlanUsageDto`: gói **đang thực sự hiệu lực** (hết hạn → gói mặc định), đếm toà nhà/căn hộ/tài khoản nhân sự so với hạn mức, trạng thái 4 module |
| `Plans/PlanDtoMapper.cs` | Map `Plan`/`TenantPlan` → DTO |
| `Plans/StaffAccountQuota.cs` | Định nghĩa duy nhất "tài khoản nào chiếm ghế" + `CheckAsync`, `CheckRoleGrantAsync`, `CountAsync` |
| `Plans/StaffSeatGrantedHandler.cs` | `EntityCreatedEventData<IdentityUserRole>` → chặn theo `MaxStaffAccounts` ở đúng chỗ ghế bị chiếm |
| `Plans/TenantCreatedPlanHandler.cs` | Tenant mới → gán gói mặc định |
| `Plans/ExpiredPlanWorker.cs` | Background worker chạy mỗi ngày: `TenantPlan` hết hạn → đưa về gói mặc định |
| `Plans/Dtos/PlanDtos.cs` | `PlanDto`, `PlanFeatureDto`, `CreateUpdatePlanDto`, `TenantPlanDto`, `AssignPlanDto`, `PlanUsageDto`, `PlanQuotaDto`, `PlanModuleDto` |

---

## 3. Backend — VBuilding.EntityFrameworkCore

| File | Vai trò |
|---|---|
| `EntityFrameworkCore/VBuildingDbContext.cs` | DbContext duy nhất. `[ReplaceDbContext]` cho Identity + TenantManagement. 13 DbSet nghiệp vụ + DbSet của module ABP. Cấu hình bảng/index/precision |
| `EntityFrameworkCore/VBuildingEntityFrameworkCoreModule.cs` | Đăng ký DbContext, `AddDefaultRepositories(includeAllEntities: true)`, `UseSqlServer()` |
| `EntityFrameworkCore/VBuildingDbContextFactory.cs` | Design-time factory — đọc connection string từ `../VBuilding.DbMigrator/appsettings.json` |
| `EntityFrameworkCore/PostgreSqlCompatibility.cs` | *(nhánh postgresql)* Bật legacy timestamp của Npgsql; tên assembly migration PostgreSQL |
| `EntityFrameworkCore/VBuildingDbContext.PostgreSql.cs` | *(nhánh postgresql)* `PostgreSqlModelConvention`: dịch filter index SQL Server sang PostgreSQL, cột chuỗi thành `citext` |
| `../VBuilding.PostgreSqlMigrations/` | *(nhánh postgresql)* Migration PostgreSQL + `PostgreSqlDbContextFactory` cho `dotnet ef`; `Migrations/` của project này (SQL Server) không biên dịch trên nhánh này |
| `EntityFrameworkCore/EntityFrameworkCoreVBuildingDbSchemaMigrator.cs` | Cài đặt `IVBuildingDbSchemaMigrator` bằng `Database.MigrateAsync()` |
| `Migrations/20260820075011_Initial.cs` (+ `.Designer.cs`) | Migration khởi tạo schema |
| `Migrations/20260914082841_Cases_Plans_Invitations_Billing.cs` (+ `.Designer.cs`) | Bảng vụ việc, gói dịch vụ, lời mời, thanh toán |
| `Migrations/20261030042035_Case_Code_UniquePerTenant.cs` (+ `.Designer.cs`) | Mã vụ việc unique theo `(TenantId, Code)` thay vì toàn database |
| `Migrations/20261105071852_Apartment_Cards_Vehicle_OwnerName.cs` (+ `.Designer.cs`) | 4 cột số thẻ trên `AppApartments`, cột `OwnerName` trên `AppVehicles` |
| `Migrations/20261105091323_Case_ReporterKind_PermissionChangeLog.cs` (+ `.Designer.cs`) | Cột `ReporterKind` trên `AppCases`, bảng `AppPermissionChangeLogs` |
| `Migrations/20261106021132_Project_Above_Building.cs` (+ `.Designer.cs`) | Bảng `AppProjects`, cột `ProjectId` trên `AppBuildings`; SQL backfill tạo dự án `DEFAULT` cho mỗi tenant đã có toà nhà rồi mới gắn FK |
| `Migrations/VBuildingDbContextModelSnapshot.cs` | Snapshot model (sinh tự động — không sửa tay) |

**DbSet nghiệp vụ**: `Buildings, Floors, Apartments, Residents, Vehicles, Pets, FeeTypes, Invoices, InvoiceItems, Payments, MaintenanceRequests, MaintenanceComments, UserInvitations, PermissionChangeLogs`.

**Unique index** (đều kèm `HasFilter("[IsDeleted] = 0")`):

| Bảng | Cột |
|---|---|
| Building, FeeType, MaintenanceRequest | `(TenantId, Code)` |
| Floor | `(BuildingId, Level)` |
| Apartment | `(BuildingId, Code)` |
| Vehicle | `(TenantId, PlateNumber)` |
| Invoice | `(ApartmentId, PeriodYear, PeriodMonth)` |
| UserInvitation | `TokenHash` |

**Index thường**: `(TenantId, Phone)` + `UserId` (Resident), `(BuildingId, Status)` (Invoice, MaintenanceRequest), `InvoiceId` (Payment), `RequestId` (MaintenanceComment), `(TenantId, Email, Status)` (UserInvitation).

---

## 4. Backend — VBuilding.HttpApi.Host

| File | Vai trò |
|---|---|
| `Program.cs` | Entry point: Serilog (file `Logs/logs.txt` rolling + console), Autofac, khởi tạo ABP app |
| `VBuildingHttpApiHostModule.cs` | JWT (ném lỗi nếu `Jwt:Key` rỗng/< 32 ký tự), CORS từ `App:CorsOrigins`, Swagger + Bearer scheme, conventional controllers, map mã lỗi 401/403/423, pipeline |
| `Auth/JwtOptions.cs` | Options section `Jwt`: Issuer, Audience, Key, AccessTokenMinutes, RefreshTokenDays |
| `Auth/JwtTokenService.cs` | Sinh access/refresh token với claim ABP, validate refresh token |
| `Controllers/AuthController.cs` | `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`; kèm `LoginRequest`, `RefreshRequest`, `LoginResponse`, `CurrentUserProfile` |
| `Controllers/ImportController.cs` | `GET /api/import/{apartments\|residents}/template`, `POST /api/import/{apartments\|residents}?buildingId=`. Giới hạn 10 MB, chỉ `.xlsx`/`.xlsm` |
| `Controllers/ReportController.cs` | `GET /api/reports/export?year=&buildingId=` → `vbuilding-report-{year}.xlsx` |
| `appsettings.json` | `App:SelfUrl`, `App:CorsOrigins`, `ConnectionStrings:Default`, `Jwt:*` (Key để **rỗng** có chủ ý), `Settings:*` (SMTP, `VBuilding.Invitations.ClientUrl`, `ValidDays`), `Logging` |
| `appsettings.Development.json` | `Jwt:Key` dev placeholder + Logging |
| `Properties/launchSettings.json` | `https://localhost:44300;http://localhost:5001`, launchUrl `swagger` |

---

## 5. Backend — VBuilding.DbMigrator

| File | Vai trò |
|---|---|
| `Program.cs` | Entry point console, content root = thư mục exe |
| `DbMigratorHostedService.cs` | Khởi tạo ABP app → gọi `VBuildingDbMigrationService.MigrateAsync()` → thoát |
| `VBuildingDbMigratorModule.cs` | Module phụ thuộc EFCore + Application |
| `appsettings.json` | Connection string cho migrator (`appsettings.secrets.json` là file local, đã gitignore) |

---

## 6. Bảng entity & enum

### Entity

Tất cả (trừ `InvoiceItem`, `MaintenanceComment`) là `FullAuditedAggregateRoot<Guid>, IMultiTenant`.

| Entity | File | Property chính | Quan hệ |
|---|---|---|---|
| `Project` | `Domain/Buildings/Project.cs` | Code (unique/tenant, upper), Name, Address?, IsActive | Cha của Building; không bị giới hạn bởi gói |
| `Building` | `Domain/Buildings/Building.cs` | ProjectId, Code (unique/tenant, upper), Name, Address?, NumberOfFloors, IsActive | → Project (Restrict); cha của Floor, Apartment, Invoice, MaintenanceRequest |
| `Floor` | `Domain/Buildings/Floor.cs` | BuildingId, Name, Level | → Building (Restrict) |
| `Apartment` | `Domain/Buildings/Apartment.cs` | BuildingId, FloorId, Code, Area(10,2), BedroomCount, Status, Cards (complex: ElevatorCards, CarCards, MotorbikeCards, BicycleCards) | → Building, Floor (Restrict) |
| `Resident` | `Domain/Residents/Resident.cs` | ApartmentId, UserId?, FullName, Phone, Email, IdentityNumber, DateOfBirth, Gender, Type, RelationshipToOwner, IsPrimaryContact, MovedInAt/OutAt, Note, IsActive | → Apartment (Restrict), liên kết IdentityUser |
| `Vehicle` | `Domain/Vehicles/Vehicle.cs` | ApartmentId, ResidentId?, OwnerName?, PlateNumber, Type, Brand, Color, CardNumber, RegisteredAt, ExpiredAt, IsActive, Note | → Apartment (Restrict), Resident (NoAction) |
| `Pet` | `Domain/Pets/Pet.cs` | ApartmentId, Name, Species, Breed, Color, VaccinatedAt, IsActive, Note | → Apartment (Restrict) |
| `FeeType` | `Domain/Billing/FeeType.cs` | Code, Name, Calculation, UnitPrice(18,2), Unit, IsActive, Note | Được InvoiceItem tham chiếu (Restrict) |
| `Invoice` | `Domain/Billing/Invoice.cs` | BuildingId, ApartmentId, Code, PeriodYear/Month, IssueDate, DueDate, TotalAmount, PaidAmount, `Outstanding` (Ignore), Status, Note, Items | → Building, Apartment (Restrict); HasMany Items (Cascade) |
| `InvoiceItem` | `Domain/Billing/Invoice.cs` | InvoiceId, FeeTypeId, Description, Quantity, UnitPrice, Amount | `Entity<Guid>`, con của Invoice |
| `Payment` | `Domain/Billing/Payment.cs` | InvoiceId, Amount, PaidAt, Method, Reference, Note | → Invoice (Cascade) |
| `MaintenanceRequest` | `Domain/Maintenance/MaintenanceRequest.cs` | BuildingId, FloorId?, ApartmentId?, ReportedByResidentId?, Code, Title, Description, Category, Priority, Status, AssignedToUserId?, AssignedAt, DueDate, CompletedAt, Resolution, `IsOverdue` (Ignore), Comments | → Building (Restrict), Apartment/Floor (NoAction) |
| `MaintenanceComment` | `Domain/Maintenance/MaintenanceRequest.cs` | RequestId, AuthorUserId?, Content (≤2000) | `CreationAuditedEntity<Guid>`, con của MaintenanceRequest |
| `UserInvitation` | `Domain/Invitations/UserInvitation.cs` | Email, TokenHash, RoleNames (CSV), BuildingId?, ExpiresAt, Status, AcceptedAt, AcceptedUserId, LastSentAt, SendCount | Tham chiếu lỏng Building & IdentityUser |

### Enum

| Enum | File | Giá trị |
|---|---|---|
| `ApartmentStatus` | `Buildings/ApartmentStatus.cs` | Vacant=0, Occupied=1, Renting=2, UnderRepair=3 |
| `ResidentType` | `Residents/ResidentType.cs` | Owner=0, Tenant=1, FamilyMember=2, Authorized=3 |
| `Gender` | `Residents/ResidentType.cs` | Unknown=0, Male=1, Female=2 |
| `VehicleType` | `Vehicles/Vehicle.cs` | Motorbike=0, Car=1, Bicycle=2, ElectricBike=3, Other=9 |
| `FeeCalculation` | `Billing/FeeType.cs` | Fixed=0, PerSquareMeter=1, PerVehicle=2, PerResident=3 |
| `InvoiceStatus` | `Billing/Invoice.cs` | Draft=0, Issued=1, PartiallyPaid=2, Paid=3, Overdue=4, Cancelled=9 |
| `PaymentMethod` | `Billing/Payment.cs` | Cash=0, BankTransfer=1, QrCode=2, Card=3, Other=9 |
| `MaintenanceCategory` | `Maintenance/MaintenanceRequest.cs` | Electricity=0, Water=1, Elevator=2, AirConditioning=3, Cleaning=4, Security=5, FireSafety=6, Other=9 |
| `MaintenancePriority` | `Maintenance/MaintenanceRequest.cs` | Low=0, Normal=1, High=2, Urgent=3 |
| `MaintenanceStatus` | `Maintenance/MaintenanceRequest.cs` | New=0, Assigned=1, InProgress=2, Completed=3, Rejected=8, Closed=9 |
| `InvitationStatus` | `Invitations/UserInvitation.cs` | Pending=0, Accepted=1, Revoked=2 |

> Mọi giá trị enum được mirror ở `frontend/src/api/enums.js` và nhãn ở nhóm `enums.*` trong hai file locale. Sửa một nơi phải sửa cả ba.

---

## 7. Bảng AppService & permission

Không có interface `I*AppService`; ABP sinh REST theo `/api/app/{service}/{method}`.

### ProjectAppService — `[Authorize(Projects.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync()` | Default | Danh sách dự án kèm số toà nhà và số căn hộ |
| `GetAsync(id)` | Default | Chi tiết dự án kèm số toà nhà / căn hộ |
| `CreateAsync` | `Projects.Create` | Tạo dự án, mã unique theo tenant |
| `UpdateAsync` | `Projects.Edit` | Cập nhật |
| `DeleteAsync` | `Projects.Delete` | Xoá (chặn nếu còn toà nhà) |

### BuildingAppService — `[Authorize(Buildings.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync(projectId?)` | Default | Danh sách toà nhà kèm tên dự án và số căn hộ, lọc được theo dự án |
| `GetAsync(id)` | Default | Chi tiết toà nhà |
| `CreateAsync` | `Buildings.Create` | Tạo toà nhà, mã unique theo tenant |
| `UpdateAsync` | `Buildings.Edit` | Cập nhật |
| `DeleteAsync` | `Buildings.Delete` | Xoá (chặn nếu còn tầng) |

### FloorAppService — `[Authorize(Floors.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync(buildingId?)` | Default | Danh sách tầng |
| `CreateAsync` | `Floors.Create` | Tạo tầng qua `ApartmentManager` |
| `GenerateAsync` | `Floors.Create` | Sinh hàng loạt tầng + căn hộ theo dải level, bỏ qua bản ghi đã có |
| `UpdateAsync` | `Floors.Edit` | Đổi tên/level |
| `DeleteAsync` | `Floors.Delete` | Xoá (chặn nếu còn căn hộ) |

### ApartmentAppService — `[Authorize(Apartments.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync` | Default | Phân trang, join tên toà/tầng + primary contact; cư dân chỉ thấy căn của mình. `Status` lọc đúng một trạng thái; `IsOccupied=true` lọc mọi trạng thái khác `Vacant` (dashboard dùng để tính tỷ lệ lấp đầy) |
| `GetLookupAsync(buildingId)` | Default | Danh sách rút gọn cho dropdown |
| `GetAsync(id)` | Default | Chi tiết kèm cư dân, xe, thú nuôi |
| `CreateAsync` / `UpdateAsync` / `DeleteAsync` | `Apartments.Create/Edit/Delete` | Xoá bị chặn nếu còn cư dân/xe/thú nuôi |

### ResidentAppService — `[Authorize(Residents.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync` / `GetAsync` | Default | Danh sách + chi tiết |
| `CreateAsync` / `UpdateAsync` | `Residents.Create/Edit` | Xử lý primary contact, đồng bộ trạng thái căn hộ |
| `DeleteAsync` | `Residents.Delete` | Chặn nếu đang sở hữu xe |
| `CreateAccountAsync` | `Residents.ManageAccount` | Tạo user, gán role `resident`, bắt đổi mật khẩu lần đầu |

### VehicleAppService — `[Authorize(Vehicles.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync` / `GetAsync` | Default | Danh sách + chi tiết |
| `GetByPlateNumberAsync` | Default | Tra cứu nhanh ở cổng bảo vệ → `GET /api/app/vehicle/by-plate-number?plateNumber=` (frontend chưa dùng) |
| `CreateAsync` / `UpdateAsync` / `DeleteAsync` | `Vehicles.Create/Edit/Delete` | Qua `VehicleManager` |

### FeeTypeAppService — `[Authorize(FeeTypes.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync(onlyActive)` | Default | Kèm số lần đã dùng |
| `CreateAsync` / `UpdateAsync` | `FeeTypes.Create/Edit` | Mã unique |
| `DeleteAsync` | `FeeTypes.Delete` | Chặn nếu đang dùng (`FeeTypeInUse`) |

### InvoiceAppService — `[Authorize(Invoices.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync` / `GetSummaryAsync` / `GetAsync` | Default | List, số liệu stat card, chi tiết |
| `GenerateAsync` | `Invoices.Generate` | Sinh hoá đơn cả toà cho 1 kỳ |
| `RecordPaymentAsync` / `DeletePaymentAsync` | `Invoices.Collect` | Ghi nhận / huỷ thanh toán |
| `CancelAsync` / `RefreshOverdueAsync` | `Invoices.Edit` | Huỷ (chặn nếu đã thu tiền) / cập nhật quá hạn |
| `DeleteAsync` | `Invoices.Delete` | Xoá hoá đơn |

### MaintenanceAppService — `[Authorize(MaintenanceRequests.Default)]`

> Lớp hằng tên là `VBuildingPermissions.MaintenanceRequests`, nhưng chuỗi permission sinh ra là `VBuilding.Maintenance.*` (khớp với `P.maintenance` ở frontend).

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync` / `GetGroupedByFloorAsync` / `GetSummaryAsync` / `GetAsync` | Default | List, board theo tầng, thống kê, chi tiết |
| `CreateAsync` / `UpdateAsync` | `MaintenanceRequests.Create/Edit` | Đổi priority kéo theo DueDate |
| `AssignAsync` | `MaintenanceRequests.Assign` | Giao cho kỹ thuật viên |
| `ChangeStatusAsync` | `MaintenanceRequests.Process` | Đổi trạng thái + resolution |
| `AddCommentAsync` | Default | Thêm bình luận |
| `DeleteAsync` | `MaintenanceRequests.Delete` | Xoá ticket |

### InvitationAppService — `[Authorize(Invitations.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync` | Default | Phân trang, join tên toà + người mời, tính `IsExpired` |
| `CreateAsync` | `Invitations.Create` | Gửi hàng loạt (≤ 50 email), trả kết quả từng địa chỉ |
| `ResendAsync` | `Invitations.Resend` | Cấp token mới + gửi lại |
| `RevokeAsync` / `DeleteAsync` | `Invitations.Revoke` | Thu hồi / xoá |
| `GetByTokenAsync` / `AcceptAsync` | `[AllowAnonymous]` | Preview lời mời / tạo tài khoản trong đúng tenant |

### ImportAppService — `[RemoteService(false)]` + `[Authorize(Import.Default)]`

`BuildApartmentTemplate()`, `BuildResidentTemplate()`, `ImportApartmentsAsync(buildingId, stream)`, `ImportResidentsAsync(buildingId, stream)`. Chỉ truy cập qua `ImportController`.

### PermissionChangeLogAppService — `[Authorize(PermissionHistory.Default)]`

| Method | Permission | Mô tả |
|---|---|---|
| `GetListAsync` | Default | Lịch sử phân quyền mới nhất trước; lọc `TargetKind` (role/user), `TargetKey`, `Filter`. Tên quyền được dịch sẵn theo `Accept-Language` |

### ReportAppService — `[Authorize(Reports.Default)]`

`GetOverviewAsync(filter)` (REST) và `BuildExcelAsync(filter)` (`[RemoteService(false)]` + `Reports.Export`, gọi qua `ReportController`).

### UserPreferenceAppService — `[Authorize]`

`GetAsync()`, `UpdateAsync(dto)`, `ResetAsync()` — lưu ở cấp user qua `ISettingManager`.

### Role mặc định (seeder)

| Role | Quyền |
|---|---|
| `admin` | Toàn quyền (ABP tạo sẵn) |
| `manager` | Gần như toàn bộ nghiệp vụ + Identity Users CRUD + `Roles.Default` (cố tình **không** có `Roles.ManagePermissions`) |
| `security` | Xem building/apartment/resident/vehicle/pet, tạo & sửa ticket |
| `technician` | Building/apartment/maintenance + `Maintenance.Process` |
| `resident` | Xem building/apartment/vehicle/invoice/maintenance, tạo ticket |

---

## 8. Frontend — cấu trúc

Đường dẫn tính từ `frontend/`.

### Gốc

| File | Vai trò |
|---|---|
| `src/main.jsx` | Entry React 18, render `<App/>` trong StrictMode, import `./i18n` |
| `src/App.jsx` | Khai báo route + bọc `ThemeSettingsProvider` → `AuthProvider` → `BrowserRouter` |
| `index.html` | `lang="vi"`, title "VBuilding Admin", mount `#root` |
| `vite.config.js` | Cấu hình Vite, dev port 5173 |
| `.env.example` | Mẫu cho `VITE_API_URL` — biến môi trường duy nhất (`.env` thật là file local, đã gitignore) |
| `Dockerfile`, `.dockerignore`, `nginx.conf` | Build image và phục vụ static bundle |
| `eslint.config.js`, `.prettierrc.json`, `.prettierignore` | Lint + format |
| `scripts/generate-api-types.mjs` | `npm run gen:api`: đọc OpenAPI của API đang chạy (mặc định `http://localhost:5001/swagger/v1/swagger.json`, ghi đè bằng `OPENAPI_URL`) qua `openapi-typescript`, ghi ra `src/api/schema.d.ts` |

### `src/api`

| File | Vai trò |
|---|---|
| `api/client.js` | ⭐ Instance axios đang được mọi page dùng. baseURL `VITE_API_URL \|\| https://localhost:44300`; interceptor gắn `Bearer` + `Accept-Language`; xử lý 401 → refresh (gộp request song song vào 1 promise) → replay, thất bại thì `clearAuth()` + về `/login`. **Default export**: `api`. **Named export**: `STORAGE_KEY='vbuilding.auth'`, `loadAuth`, `saveAuth`, `clearAuth`, `errorMessage`, `paging`. (`api/index.js` re-export `api` thành named — dễ nhầm) |
| `api/permissions.js` | Object `P` — tên permission backend (`VBuilding.*`, `AbpIdentity.*`, `AbpTenantManagement.*`) |
| `api/enums.js` | Mảng giá trị enum mirror backend, map màu, `enumOptions(t, group, values)`, `formatCurrency`, `formatCompact`, `formatDate`, `formatDateTime` |
| `api/schema.d.ts` | Type sinh tự động từ Swagger — **không sửa tay**, chạy lại `npm run gen:api` sau khi đổi DTO/endpoint. Chỉ có type, không có code runtime; resource dùng qua JSDoc `import('../schema').components['schemas']` (ví dụ `casesApi.get`, `casesApi.setEta`) |
| `api/index.js` | 🆕 Barrel export cho tầng API (client + toàn bộ `resources/*`) |
| `api/resources/httpHelpers.js` | 🆕 `body`, `items`, `queryParams`, `saveBlob`, `rethrowBlobError` |
| `api/resources/account.js` | 🆕 `authApi` (login, me), `userPreferencesApi` (get/save/reset) |
| `api/resources/identity.js` | 🆕 `usersApi`, `rolesApi`, `tenantsApi`, `accountApi` |
| `api/resources/permissionGrants.js` | 🆕 `permissionGrantsApi`, `GRANT_PROVIDER`, `isGrantedBy`, `grantingRoleOf` |
| `api/resources/permissionHistory.js` | `permissionHistoryApi.list`, `PERMISSION_TARGET`, `PERMISSION_CHANGE` |
| `api/resources/invitations.js` | 🆕 `invitationsApi`, `INVITATION_STATUS`, `INVITATION_STATUS_KEY` |
| `api/resources/projects.js` | `projectsApi` (list/get/create/update/remove) |
| `api/resources/buildings.js` | 🆕 `buildingsApi`, `floorsApi`, `apartmentsApi` |
| `api/resources/people.js` | 🆕 `residentsApi`, `vehiclesApi` |
| `api/resources/billing.js` | 🆕 `feeTypesApi`, `invoicesApi` |
| `api/resources/maintenance.js` | 🆕 `maintenanceApi` |
| `api/resources/reports.js` | 🆕 `reportsApi.overview`, `reportsApi.exportExcel` |
| `api/resources/imports.js` | 🆕 `IMPORT_KIND`, `importsApi.downloadTemplate`, `importsApi.upload` |

**Chú thích ký hiệu dùng cho cả mục 8:**

- ⭐ = đang chạy thật, được các route component trong `App.jsx` dùng.
- 🆕 = tầng refactor. **Không route component nào dùng.** Một phần đã được `pages/fees/*` và `pages/roles/*` import, nhưng bản thân hai thư mục đó cũng chưa được nối vào routing → toàn bộ vẫn là dead code. Chi tiết ở mục nợ kỹ thuật trong CLAUDE.md.

### `src/components`

| File | Props chính | Mục đích |
|---|---|---|
| `Layout.jsx` | — | ⭐ Khung app: AppBar + Drawer (`drawerWidth = 268`), menu lọc theo permission, menu ngôn ngữ / dark mode / tài khoản, `<Outlet/>` |
| `RequirePermission.jsx` | `permission`, `children` | ⭐ Guard route: loading, redirect `/login`, ép `/change-password`, chặn thiếu quyền |
| `BuildingFilter.jsx` | `value`, `onChange`, `allowAll`, `sx` | ⭐ Select toà nhà dùng chung, tự chọn toà đầu tiên; gom theo dự án (ListSubheader) khi có hơn một dự án |
| `PageHeader.jsx` | `title`, `subtitle`, `actions` | ⭐ Header trang |
| `StatCard.jsx` | `icon`, `label`, `value`, `hint`, `trend`, `color`, `onClick` | ⭐ Thẻ số liệu |
| `StatusChip.jsx` | `label`, `color`, `size`, `icon` | ⭐ Chip trạng thái nền nhạt |
| `StatusPill.jsx` | `label`, `color`, `size` | ⭐ Pill có chấm màu |
| `UserAvatar.jsx` | `name`, `size`, `sx` | ⭐ Avatar chữ cái, màu theo hash tên |
| `ImportDialog.jsx` | `open`, `onClose`, `buildingId`, `kind`, `onDone` | ⭐ Import Excel + bảng lỗi từng dòng |
| `InviteUsersDialog.jsx` | `open`, `onClose`, `onInvited`, `roles`, `buildings` | ⭐ Mời user 2 bước (email/CSV → role, toà, hạn) |
| `UserPermissionsDrawer.jsx` | `open`, `user`, `onClose(changed)`, `users`, `editable` | ⭐ Sửa grant cấp user; quyền kế thừa từ role bị khoá |
| `DataTable.jsx` | `columns`, `rows`, `getRowKey`, `loading`, `pagination`, `emptyMessage`, `size`, `isRowSelected`, `onRowClick` | 🆕 Bảng list chuẩn |
| `FormDialog.jsx` | `open`, `title`, `onClose`, `onSubmit`, `submitLabel`, `submitting`, `submitDisabled`, `maxWidth`, `error` | 🆕 Khung dialog form; `error` hiện ngay trong dialog |
| `PasswordField.jsx` | mọi prop của `TextField` | Ô mật khẩu có nút con mắt hiện/ẩn |
| `ConfirmDialog.jsx` | `open`, `title`, `message`, `confirmLabel`, `destructive=false`, `onConfirm`, `onCancel` | 🆕 Dialog xác nhận, đi kèm `hooks/useConfirm.js` |
| `NoticeBar.jsx` | `notice`, `onClose` | 🆕 Alert render từ `useNotice` |
| `SearchField.jsx` | `value`, `onChange`, `onSubmit`, `placeholder`, `sx` | 🆕 Ô tìm kiếm Enter-to-submit |

### `src/hooks`, `src/utils` — 🆕 tầng refactor

| File | Vai trò | Ai đang import |
|---|---|---|
| `hooks/index.js` | Barrel export hooks | — |
| `hooks/usePagedList.js` | List phân trang + search + chống race (requestSeq) | `pages/fees/useInvoices.js` |
| `hooks/useLookup.js` | Nạp dropdown, giữ lỗi thay vì nuốt | chưa ai |
| `hooks/useNotice.js` | Banner thông báo + `run(action, {success})` | chưa ai |
| `hooks/useConfirm.js` | Xác nhận hành động, dùng với `ConfirmDialog` | chưa ai |
| `utils/format.js` | `formatDate/DateTime/Currency/Number/Percent`, `toDateInput`, `fromDateInput` (xử lý UTC không offset) | `pages/fees/*` (5 file) |
| `utils/roles.js` | `sortRoles`, `sortRoleNames` (admin → manager → board → staff → investor → partner → resident, role tự tạo xếp sau theo ABC), `roleLabel(t, name)` đọc `roleNames.*` | `pages/users/*`, `pages/roles/*`, `pages/invitations/AcceptInviteForm.jsx` |

### `src/context`, `src/theme`, `src/i18n`

| File | Vai trò |
|---|---|
| `context/AuthContext.jsx` | Bootstrap `GET /api/auth/me`, `login`, `logout`, và cung cấp `auth`, `user`, `roles`, `permissions`, `loading`, `can(p)`, `hasRole(r)`, `isAdmin`. Hook `useAuth()`. localStorage `vbuilding.auth` |
| `theme/ThemeSettingsContext.jsx` | `preferences`, `savedPreferences` (phát hiện dirty), `systemMode`, `saving`; `reload/save/reset/setPreview/resetToDefaults`; bọc `ThemeProvider` + `CssBaseline`. Hook `useThemeSettings()`. localStorage `vbuilding.theme` |
| `theme/buildTheme.js` | `ACCENT_COLORS` (7 màu, mặc định mint `#12b3a8`), `DEFAULT_PREFERENCES` (`system` / mint / comfortable / radius 14 / font 14), `resolveMode`, `buildTheme` (palette, spacing theo density, typography Inter, soft shadows, override component) |
| `i18n/index.js` | `SUPPORTED_LANGUAGES` = vi + en, `fallbackLng: 'vi'`, detect `localStorage → navigator`, key `vbuilding.lang`, namespace duy nhất `translation` |
| `i18n/locales/vi.json`, `en.json` | Bản dịch. Nhóm key cấp 1: `common, nav, auth, dashboard, users, roles, permissionActions, permissions, roleDescriptions, invitations, buildings, apartments, residents, vehicles, tenants, import, enums, settings, fees, maintenance, reports` |

### `src/pages` — endpoint mỗi trang gọi

| Page | Endpoint sử dụng | Dialog / thao tác chính |
|---|---|---|
| `LoginPage.jsx` | `POST /api/auth/login` (qua `AuthContext.login`) | Form đăng nhập, select ngôn ngữ, nút điền nhanh chỉ khi `import.meta.env.DEV` |
| `AcceptInvitePage.jsx` | `GET /api/app/invitation/by-token?token=`, `POST /api/app/invitation/accept` | Preview lời mời → tạo tài khoản |
| `ChangePasswordPage.jsx` | `POST /api/account/my-profile/change-password` | Form đổi mật khẩu |
| `DashboardPage.jsx` | `GET /api/app/building`, `/api/app/apartment`, `/api/app/resident`, `/api/app/vehicle`, `/api/app/report/overview?year=` | StatCard + AreaChart 6 tháng (gọi có điều kiện theo `can`, lỗi bị nuốt) |
| `projects/ProjectsPage.jsx` (+ `ProjectTable`, `ProjectDialog`, `useProjects.js`, `projectRules.js`) | `/api/app/project` (CRUD) | Danh sách dự án kèm số toà nhà / căn hộ, dialog thêm/sửa; `projectRules.buildingSections` gom toà nhà theo dự án cho `BuildingFilter` |
| `buildings/BuildingsPage.jsx` (+ `BuildingDialog`, `useBuildings.js`, `buildingRules.js`) | `GET/PUT /api/app/building`, `GET /api/app/project` | Bảng toà nhà có cột dự án; dialog sửa (cần `Buildings.Edit` + `Projects.Default`) để chuyển toà nhà sang dự án khác — chỉ liệt kê dự án đang hoạt động |
| `ApartmentsPage.jsx` | `/api/app/apartment` (CRUD + list), `GET /api/app/floor?buildingId=`, `POST /api/app/floor/generate`, `/api/import/apartments*` | Form căn hộ (trạng thái nhóm Trống / Đang ở qua `ApartmentStatusMenuItems.jsx`, 4 ô số thẻ), dialog generate tầng+căn, dialog chi tiết, `ImportDialog` |
| `ResidentsPage.jsx` | `/api/app/resident` (CRUD), `GET /api/app/apartment/lookup/{buildingId}`, `POST /api/app/resident/{id}/account` | Form cư dân, dialog tạo tài khoản portal, `ImportDialog` |
| `VehiclesPage.jsx` | `/api/app/vehicle` (CRUD), `/api/app/apartment/lookup/{id}`, `GET /api/app/resident?ApartmentId=` | Form xe (chọn căn hộ → nạp cư dân; ô tên chủ xe hiện khi không chọn cư dân) |
| `FeesPage.jsx` | `/api/app/invoice` + `/summary` + `/{id}` + `/generate` + `/{id}/record-payment` + `/{id}/cancel`, `/api/app/fee-type` (CRUD) | 2 tab (Hoá đơn / Loại phí), 4 StatCard, dialog chi tiết, ghi nhận thanh toán, phát hành hàng loạt, thêm/sửa loại phí |
| `MaintenancePage.jsx` | `/api/app/maintenance` (CRUD), `/grouped-by-floor`, `/summary`, `/{id}/assign`, `/change-status`, `/comment`, `/api/app/apartment/lookup/{id}`, `GET /api/identity/users` | 4 StatCard + accordion theo tầng; dialog tạo/sửa, chi tiết + comment, gán người xử lý |
| `ReportsPage.jsx` | `GET /api/app/report/overview?year=&buildingId=`, `GET /api/reports/export` (blob) | Filter năm + `BuildingFilter`, StatCard, biểu đồ recharts, nút Export |
| `UsersPage.jsx` | `/api/identity/users` (CRUD + `/{id}/roles`), `GET /api/identity/roles/all`, `GET /api/app/building`, `/api/app/invitation` + `/{id}/resend` + `/{id}/revoke` | 2 tab (Users / Lời mời), thêm user, gán role, reset mật khẩu, `UserPermissionsDrawer`, `InviteUsersDialog`, bulk action |
| `RolesPage.jsx` | `GET /api/identity/roles/all`, `GET/PUT /api/permission-management/permissions`, `GET /api/app/permission-change-log` | Hai tab: ma trận permission (khối theo feature, dòng theo role, cột theo action; chỉ lưu role có thay đổi) và lịch sử phân quyền (`pages/roles/PermissionHistoryPanel.jsx`, chỉ hiện khi có `PermissionHistory.Default`) |
| `TenantsPage.jsx` | `GET/POST /api/multi-tenancy/tenants` | Dialog thêm tenant |
| `SettingsPage.jsx` | Gián tiếp qua `useThemeSettings()` → `/api/app/user-preference` | Chọn theme mode, accent, density, radius, font size; Lưu / Khôi phục mặc định |

### `src/pages/fees` và `src/pages/roles` — 🆕 module refactor CHƯA được nối vào

13 file dưới đây đã tách logic của `FeesPage.jsx` và `RolesPage.jsx` sang tầng mới (`api/index.js`, `hooks/usePagedList`, `utils/format.js`, `DataTable`, `SearchField`), nhưng **`FeesPage.jsx` và `RolesPage.jsx` không import chúng** — hai page đó vẫn là bản cũ tự chứa, gọi `api/client` trực tiếp. Grep `./fees/` và `./roles/` cho 0 kết quả.

| File | Vai trò |
|---|---|
| `pages/fees/invoiceRules.js` | Quy tắc suy diễn trạng thái/nhãn hoá đơn |
| `pages/fees/useInvoices.js` | Hook danh sách hoá đơn (dùng `usePagedList` + `api/index.js`) |
| `pages/fees/useFeeTypes.js` | Hook danh sách loại phí |
| `pages/fees/InvoiceFilters.jsx` | Thanh lọc hoá đơn (dùng `SearchField`) |
| `pages/fees/InvoiceTable.jsx` | Bảng hoá đơn (dùng `DataTable`) |
| `pages/fees/FeeTypeTable.jsx` | Bảng loại phí (dùng `DataTable`) |
| `pages/fees/InvoiceSummaryCards.jsx` | 4 StatCard tổng/đã thu/còn nợ/quá hạn |
| `pages/fees/InvoiceDetailDialog.jsx` | Dialog chi tiết hoá đơn |
| `pages/roles/permissionMatrix.js` | Hàm thuần dựng cấu trúc ma trận permission |
| `pages/roles/usePermissionMatrix.js` | Hook nạp/ghi grant theo role |
| `pages/roles/PermissionMatrixTable.jsx` | Bảng ma trận |
| `pages/roles/MatrixFeatureRow.jsx` | Dòng nhóm feature |
| `pages/roles/MatrixRoleRow.jsx` | Dòng role + các ô checkbox action |

---

## 9. Bảng route & menu frontend

### Route (`src/App.jsx`)

| Path | Component | Permission |
|---|---|---|
| `/login` | `LoginPage` | public |
| `/accept-invite` | `AcceptInvitePage` | public (`?token=`) |
| `/` | `DashboardPage` | chỉ cần đăng nhập |
| `/settings` | `SettingsPage` | chỉ cần đăng nhập |
| `/change-password` | `ChangePasswordPage` | chỉ cần đăng nhập |
| `/projects` | `ProjectsPage` | `VBuilding.Projects` |
| `/buildings` | `BuildingsPage` | `VBuilding.Buildings` |
| `/apartments` | `ApartmentsPage` | `VBuilding.Apartments` |
| `/residents` | `ResidentsPage` | `VBuilding.Residents` |
| `/vehicles` | `VehiclesPage` | `VBuilding.Vehicles` |
| `/fees` | `FeesPage` | `VBuilding.Invoices` |
| `/maintenance` | `MaintenancePage` | `VBuilding.Maintenance` |
| `/reports` | `ReportsPage` | `VBuilding.Reports` + feature `VBuilding.Modules.Reports` |
| `/users` | `UsersPage` | `AbpIdentity.Users` |
| `/roles` | `RolesPage` | `AbpIdentity.Roles.ManagePermissions` |
| `/tenants` | `TenantsPage` | `AbpTenantManagement.Tenants` |
| `/plans` | `PlansPage` | `VBuilding.Plans.ViewCatalogue` |
| `*` | redirect `/` | — |

> `GUARDED_ROUTES` nhận thêm trường `feature` tuỳ chọn. Thiếu permission → hiện cảnh báo; thiếu
> feature → redirect `/`, vì cả menu lẫn route đều biến mất khi gói không bán module đó.

### Menu (`src/components/Layout.jsx` → `menuGroups`)

**Nhóm `operations`**: `nav.dashboard` (DashboardIcon, `/`, không cần quyền) · `nav.buildings` (ApartmentIcon) · `nav.apartments` (MeetingRoomIcon) · `nav.residents` (GroupsIcon) · `nav.vehicles` (DirectionsCarIcon) · `nav.fees` (ReceiptLongIcon) · `nav.maintenance` (BuildIcon) · `nav.reports` (AssessmentIcon).

**Nhóm `administration`**: `nav.users` (PeopleIcon) · `nav.roles` (SecurityIcon) · `nav.tenants` (BusinessIcon) · `nav.settings` (SettingsIcon, không cần quyền).

> Thêm trang mới phải cập nhật **cả** `App.jsx` **và** `menuGroups`.

---

## 10. Tra ngược: nghiệp vụ → file

| Muốn sửa… | Backend | Frontend |
|---|---|---|
| Quy tắc trạng thái căn hộ | `Domain/Residents/ResidentManager.cs` (`SyncApartmentStatusAsync`) | — |
| Sinh hàng loạt tầng/căn hộ | `Application/Buildings/FloorAppService.GenerateAsync` | `pages/ApartmentsPage.jsx` (dialog generate) |
| Công thức tính tiền hoá đơn | `Domain/Billing/InvoiceManager.GenerateForPeriodAsync` + `FeeType.Calculation` | `pages/FeesPage.jsx` |
| Trạng thái hoá đơn (suy diễn, không set tay) | `Domain/Billing/Invoice.cs` + `InvoiceManager` | `api/enums.js` (`InvoiceStatusColor`) |
| SLA / deadline ticket | `Domain/Maintenance/MaintenanceManager.cs` | `pages/MaintenancePage.jsx` |
| Sinh mã ticket | `Domain/Maintenance/MaintenanceManager.cs` | — |
| Chuẩn hoá & unique biển số | `Domain/Vehicles/Vehicle.NormalizePlateNumber` + `VehicleManager` | `pages/VehiclesPage.jsx` |
| Luồng mời user | `Domain/Invitations/*` + `Application/Invitations/InvitationAppService.cs` | `components/InviteUsersDialog.jsx`, `pages/UsersPage.jsx`, `pages/AcceptInvitePage.jsx` |
| Nội dung email mời | `Domain/Invitations/InvitationEmailSender.cs` | — |
| Thêm permission | `Domain/Permissions/VBuildingPermissions.cs` + `Application/Permissions/VBuildingPermissionDefinitionProvider.cs` + locale | `api/permissions.js` |
| Quyền mặc định của role | `Domain/Data/VBuildingDataSeederContributor.cs` | `pages/RolesPage.jsx` (chỉnh runtime) |
| Cột/định dạng file Excel import | `Application/Imports/ImportAppService.cs` + locale | `components/ImportDialog.jsx` |
| Nội dung báo cáo / file xuất | `Application/Reports/ReportAppService.cs` | `pages/ReportsPage.jsx` |
| Cấu hình JWT, CORS, Swagger | `HttpApi.Host/VBuildingHttpApiHostModule.cs` + `appsettings.json` | `api/client.js` (baseURL) |
| Đăng nhập / refresh token | `HttpApi.Host/Controllers/AuthController.cs` + `Auth/JwtTokenService.cs` | `api/client.js` (interceptor 401), `context/AuthContext.jsx` |
| Màu sắc / theme | — | `theme/buildTheme.js`, `pages/SettingsPage.jsx` |
| Chuỗi hiển thị | `Domain/Localization/VBuilding/{vi,en}.json` | `i18n/locales/{vi,en}.json` |
| Thêm entity mới | Xem checklist mục 3 trong CLAUDE.md | — |
| Hoàn tất refactor Fees / Roles | — | `pages/fees/*`, `pages/roles/*` (nối vào `FeesPage.jsx` / `RolesPage.jsx`) |
