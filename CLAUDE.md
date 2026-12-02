# CLAUDE.md — VBuilding

Hướng dẫn làm việc với repo này. Bản đồ file chi tiết nằm ở [INDEX.md](./INDEX.md); mô tả tính năng cho người dùng nằm ở [README.md](./README.md).

> **Đây là nhánh `postgresql`.** Nhánh này là `main` nhưng dùng PostgreSQL (Render + Neon, miễn phí), còn `main` giữ SQL Server cho Azure SQL. Đọc mục *Nhánh postgresql* ngay dưới đây trước khi sửa gì.

### Nhánh postgresql

**Luồng thay đổi một chiều:** mọi tính năng làm và merge vào `main` như bình thường, sau đó đưa sang nhánh này. **Không bao giờ merge `postgresql` vào `main`.**

```powershell
git checkout postgresql
git merge main
# Chỉ khi thay đổi đụng tới entity / DbContext: thêm migration PostgreSQL, đặt cùng tên với migration bên main
cd backend\src\VBuilding.PostgreSqlMigrations
dotnet ef migrations add <TenMigration>
git push   # Render tự deploy nhánh này; sau đó chạy DbMigrator lên Neon (DEPLOY.md, Option E)
```

CI trên nhánh này chạy `dotnet ef migrations has-pending-model-changes`, nên quên tạo migration là CI đỏ.

**Khác biệt so với `main` chỉ nằm ở các chỗ sau.** Merge từ `main` chỉ có thể xung đột ở đây:

| Chỗ | Khác gì |
|---|---|
| `EntityFrameworkCore/VBuildingEntityFrameworkCoreModule.cs`, `VBuildingDbContextFactory.cs`, `.csproj` | Npgsql thay SqlServer; `Migrations/` (migration SQL Server của main) vẫn nằm trên đĩa nhưng **không biên dịch** |
| `EntityFrameworkCore/VBuildingDbContext.PostgreSql.cs` | Convention chạy sau `OnModelCreating`: đổi filter `[IsDeleted] = 0` thành `"IsDeleted" = false`, cột chuỗi thành `citext` để tìm kiếm không phân biệt hoa thường như SQL Server |
| `EntityFrameworkCore/PostgreSqlCompatibility.cs` | Bật `Npgsql.EnableLegacyTimestampBehavior`: `DateTime` lưu như `datetime2` bên main (UTC, không múi giờ) |
| `VBuilding.PostgreSqlMigrations/` | Project riêng chứa migration PostgreSQL. Tách riêng vì EF tìm snapshot theo tên file trong project, dùng chung sẽ ghi đè snapshot SQL Server của main |
| `appsettings.json` (Host, DbMigrator), `docker-compose.yml`, `.env.example`, `render.yaml`, `ci.yml`, `Dockerfile` | Connection string, image, nhánh deploy |

Hệ quả cần nhớ:
- `OnModelCreating` giữ **y hệt** main, cứ viết `HasFilter("[IsDeleted] = 0")` như quy ước; convention tự dịch.
- Migration bên main có **SQL thuần** (ví dụ backfill dữ liệu) thì không tự sang được: viết lại câu SQL tương đương cho PostgreSQL trong migration của nhánh này.
- Đừng thêm `HasColumnType` kiểu SQL Server (`nvarchar`, `datetime2`…) vào model dùng chung; để EF tự chọn kiểu theo provider.

---

## 1. Dự án là gì

Nền tảng quản lý toà nhà chung cư dạng SaaS đa tenant.

| Thành phần | Công nghệ | Thư mục |
|---|---|---|
| Backend API | ABP Framework 10.5, .NET 10, EF Core + SQL Server | `backend/` |
| Admin web | React 18, Vite 5, MUI 5, react-router-dom 6, react-i18next, axios, recharts | `frontend/` |

Phiên bản: `backend/common.props` → `Version 0.2.0`, `AbpVersion 10.5.0`, `TargetFramework net10.0`.

Nghiệp vụ: toà nhà → tầng → căn hộ → cư dân → xe/thú nuôi; **trung tâm vụ việc** (phản ánh / sự cố / yêu cầu) theo đặc tả MVP; báo cáo; mời người dùng qua email; phân quyền chi tiết.

> **Phạm vi MVP.** Trọng tâm sản phẩm là khối B — Trung tâm vụ việc — theo `1. V-Building_Mo-ta-nghiep-vu_MVP_Case-Specification_v0.1.txt` ở gốc repo (file lưu ANSI nên tiếng Việt bị vỡ dấu, nội dung vẫn đọc được). Mục 19 của đặc tả loại thanh toán/công nợ/hoá đơn ra khỏi MVP: module Phí & Hoá đơn **vẫn còn trong code** nhưng không vai trò nào được cấp quyền `VBuilding.Invoices.*`, nên menu tự ẩn. Đừng xoá, cũng đừng mở rộng thêm.

### Trung tâm vụ việc — những luật không được phá

- **Máy trạng thái** (`Domain/Cases/CaseStateMachine.cs`) là bảng dữ liệu, không phải chuỗi `if`. Sửa luồng thì sửa bảng đó, và chỉ ở đó. `Closed`/`Rejected` là điểm cuối, không có đường quay lại — muốn mở lại thì tạo vụ việc mới tham chiếu vụ cũ.
- **Lịch sử không được xoá.** `CaseTimelineEntry` và `CaseEtaChange` chỉ có đường ghi thêm; không permission nào, không endpoint nào, không method nào trên aggregate xoá được. Đây là yêu cầu bắt buộc của mục 13.
- **Đổi ETA bắt buộc kèm lý do** và lưu đủ giá trị cũ, giá trị mới, tình trạng hiện tại, người sửa, thời điểm (mục 10). Ràng buộc nằm trong `Case.SetEta`, không phải trong AppService.
- **Ba trạng thái kết thúc** (`Resolved`/`Closed`/`Rejected`) không đi qua `change-status`. Chúng có endpoint riêng vì mỗi cái bắt buộc kèm một trường (cách xử lý / kết luận) và nằm sau một permission khác nhau.
- **Hai luật đọc** trong `CaseDtoMapper`: không có `Cases.ViewAll` thì chỉ thấy vụ việc mình gửi **hoặc được phân công cho mình** (lọc trong `IQueryable`, không lọc sau khi materialise) — đầu mối tiếp nhận là Trưởng BQL, nhân viên chỉ thấy vụ việc sau khi được giao; ghi chú nội bộ và dòng lịch sử không công khai bị cắt nếu thiếu `Cases.InternalNote`; danh tính người phản ánh bị cắt — kể cả tên hiện trong timeline — nếu thiếu `Cases.ViewReporter`.
- **SLA được copy lúc tạo** vào `Case.SlaMinutes`, không đọc động từ `IssueGroup`. Sửa cấu hình nhóm vấn đề hôm nay không được phép viết lại lời hứa đã đưa ra hôm qua.

---

## 2. Lệnh thường dùng

### Backend (chạy trong `backend/`)

```powershell
dotnet restore VBuilding.sln
dotnet build VBuilding.sln -c Debug

# BẮT BUỘC trước lần chạy đầu: Jwt:Key rỗng thì host từ chối khởi động
dotnet user-secrets set "Jwt:Key" "<chuoi-ngau-nhien->=32-ky-tu>" --project src\VBuilding.HttpApi.Host

# Tạo DB + migrate + seed (chạy trước khi start API)
dotnet run --project src\VBuilding.DbMigrator

# Chạy API — Swagger tại /swagger
dotnet run --project src\VBuilding.HttpApi.Host
# https://localhost:44300  |  http://localhost:5001
```

### Migration EF Core

Phải `cd` vào project EFCore, vì `VBuildingDbContextFactory` lấy connection string từ `{cwd}/../VBuilding.DbMigrator/appsettings.json`:

```powershell
cd src\VBuilding.EntityFrameworkCore
dotnet ef migrations add <TenMigration>
# Rồi chạy lại DbMigrator (khuyến nghị, vì kèm seed) thay cho `dotnet ef database update`
```

### Frontend (chạy trong `frontend/`)

```powershell
npm install         # dùng npm — lockfile của repo là package-lock.json, CI cũng chạy npm
npm run dev         # http://localhost:5173
npm run build
npm run lint        # eslint . --max-warnings 0
npm run format      # còn có lint:fix, format:check, preview
```

Backend cũng có bước format trong CI: `dotnet format VBuilding.sln --verify-no-changes` theo `.editorconfig` ở gốc repo.

> Thư mục `node_modules/.pnpm` chỉ là dấu vết cài cục bộ. **Đừng chạy `pnpm install`** — sẽ sinh lockfile thứ hai lệch với `.github/workflows/ci.yml`.

Biến môi trường duy nhất: `VITE_API_URL` (mặc định `https://localhost:44300`). Vite nhúng giá trị lúc build — đổi biến phải build lại.

Tài khoản dev: `admin` / `1q2w3E*`, để trống ô Tenant.

Vai trò theo đặc tả: `resident` (Cư dân) · `staff` (Nhân viên BQL) · `manager` (Trưởng BQL) · `board` (BQT). `admin` là tài khoản kỹ thuật, không phải vai trò vận hành.

---

## 3. Kiến trúc backend — luật quan trọng

Luồng phụ thuộc: `Domain ← Application ← HttpApi.Host` và `Domain ← EntityFrameworkCore ← HttpApi.Host`.
**Domain không được biết gì về EF Core hay HTTP.**

| Project | Chứa gì | KHÔNG chứa gì |
|---|---|---|
| `VBuilding.Domain` | Entity, enum, domain manager, permission names, settings, localization, data seeder | DTO, AppService, DbContext |
| `VBuilding.Application` | AppService, DTO, AutoMapper profile, permission definition provider, Excel import/export | Entity, DbContext trực tiếp (dùng `IRepository<T>`) |
| `VBuilding.EntityFrameworkCore` | `VBuildingDbContext`, migrations, schema migrator | Nghiệp vụ |
| `VBuilding.HttpApi.Host` | Program, module host, JWT, CORS, Swagger, 3 controller thủ công | Nghiệp vụ (uỷ quyền cho AppService) |
| `VBuilding.DbMigrator` | Console app migrate + seed | — |

### Quy ước bắt buộc khi thêm entity mới

1. Kế thừa `FullAuditedAggregateRoot<Guid>, IMultiTenant` với `public Guid? TenantId { get; set; }`.
   Entity con (nằm trong aggregate) dùng `Entity<Guid>` hoặc `CreationAuditedEntity<Guid>` + `IMultiTenant`.
2. Constructor `protected` không tham số cho EF, constructor `public` nhận các trường bắt buộc. Setter dùng `private set` cho trường có quy tắc nghiệp vụ.
3. Ràng buộc unique / phối hợp nhiều entity → viết trong **domain manager** (`*Manager : DomainService`), không viết trong AppService.
4. Thêm `DbSet<T>` và block cấu hình trong `VBuildingDbContext.OnModelCreating`: tên bảng prefix `App`, `MaxLength` lấy từ `VBuildingConsts.MaxLengths`, `HasPrecision` cho decimal, `Ignore` cho computed property.
   Unique index phải có `HasFilter("[IsDeleted] = 0")` vì entity soft-delete.
5. Xoá quan hệ mặc định dùng `DeleteBehavior.Restrict` (hoặc `NoAction` cho quan hệ lỏng), `Cascade` chỉ cho con trong aggregate.
6. Thêm migration rồi chạy lại DbMigrator.

### Quy ước AppService

- Kế thừa `VBuildingAppService`, **không** tạo interface `I*AppService` — ABP tự sinh REST theo quy ước `/api/app/{kebab-service}/{kebab-method}`.
- Đặt `[Authorize(VBuildingPermissions.X.Default)]` trên class, `[Authorize(...Create/Edit/Delete)]` trên method ghi.
- Service không muốn lộ ra REST thì đánh `[RemoteService(false)]` (`ImportAppService`, `ReportAppService.BuildExcelAsync`) và gọi qua controller thủ công.
- Ném lỗi nghiệp vụ bằng `BusinessException(VBuildingDomainErrorCodes.X)` (+ `.WithData(...)`) chứ không phải chuỗi cứng.

### Permission và Feature — đừng nhầm hai thứ này

Đây là chỗ dễ sai nhất của repo. Hai câu hỏi khác nhau, hai cơ chế khác nhau:

| | Permission | Feature |
|---|---|---|
| Trả lời | *"Người này được làm gì?"* | *"Workspace này mua gói nào?"* |
| Ví dụ | Trưởng BQL đóng được vụ việc, nhân viên thì không | Gói Free không có Báo cáo, tối đa 1 toà nhà |
| Tầng | Vai trò (`R`) và người dùng (`U`) | Tenant (`T`), ghi từ `Plan` |
| Kiểu giá trị | Có / không | Có / không **và số** — `MaxBuildings = 1 / 5 / -1` |
| Khai báo | `VBuildingPermissions` + `VBuildingPermissionDefinitionProvider` | `VBuildingFeatures` + `VBuildingFeatureDefinitionProvider` |
| Kiểm tra | `[Authorize(...)]`, `IPermissionChecker` | `PlanLimitChecker` |

Quy tắc: **giới hạn thương mại không bao giờ viết thành permission.** Nếu bán thêm gói mà phải đi sửa quyền của từng role trong từng tenant thì đã làm sai chỗ.

- `-1` nghĩa là **không giới hạn**. `PlanLimitChecker.GetLimitAsync` trả `null` cho nó; `GetValueAsync` thay bằng tham số `unlimitedAs` mà mỗi caller tự chọn — `int.MaxValue` sẽ làm `DateTime.AddMonths` ném lỗi.
- **Host luôn được miễn.** `admin` đăng nhập với ô Tenant trống; nếu không miễn thì nó rơi vào default của definition provider, mà default cố tình là gói Free — admin sẽ mất Báo cáo và Nhập Excel. Mọi hàm trong `PlanLimitChecker` đều mở đầu bằng kiểm tra `CurrentTenant.Id is null`. **Đừng dùng `[RequiresFeature]`** — attribute của ABP không có ngoại lệ này.
- **Hạn mức phải fail closed.** Giá trị hỏng trong `AbpFeatureValues` phải rơi về số của gói Free (`VBuildingFeatures.FreeTier`), không phải về "không giới hạn".
- `Plan` là **khuôn mẫu**, không phải nguồn sự thật lúc chạy. Gán gói sẽ copy giá trị xuống feature store của tenant; `IFeatureChecker` mới là thứ mọi kiểm tra đọc. Nhờ vậy vẫn cấp ngoại lệ cho một khách riêng lẻ được mà không phải đẻ ra gói mới.
- Sửa feature của một gói sẽ **áp lại cho mọi tenant đang dùng gói đó** — nếu không thì sửa bảng giá mà khách hàng không đổi gì.

### Thêm permission mới

1. Thêm hằng vào `Domain/Permissions/VBuildingPermissions.cs`.
2. Khai báo trong `Application/Permissions/VBuildingPermissionDefinitionProvider.cs`.
3. Thêm key hiển thị vào `Domain/Localization/VBuilding/{vi,en}.json`.
4. Thêm vào `frontend/src/api/permissions.js` (object `P`) nếu frontend cần kiểm tra.
5. Cấp cho role mặc định trong `Domain/Data/VBuildingDataSeederContributor.cs` nếu cần.

Màn hình *Roles & permissions* tự động hiển thị permission mới — không cần sửa UI.

### Multi-tenancy & bảo mật

- ABP tự gán `TenantId` khi insert và tự lọc mọi query theo tenant hiện tại. Chỉ tắt filter khi thật sự cần (ví dụ `InvitationManager.FindByTokenAsync` — người nhận chưa đăng nhập).
- Token do `AuthController` + `JwtTokenService` phát, mang claim của ABP (`AbpClaimTypes`) nên `ICurrentUser` / `ICurrentTenant` / `IPermissionChecker` hoạt động bình thường.
- Chỉ lưu SHA-256 hash của token lời mời, không lưu token gốc.
- Không commit secret: `Jwt:Key` và connection string production đi qua user-secrets / biến môi trường. Mật khẩu SMTP là encrypted setting, set qua setting-management API.

---

## 4. Kiến trúc frontend — luật quan trọng

```
main.jsx → App.jsx
  ThemeSettingsProvider → AuthProvider → BrowserRouter
    /login, /accept-invite            (public)
    RequirePermission → Layout → <Outlet/>   (các route còn lại)
```

- **Guard hai lớp**: `RequirePermission` bọc `Layout` (chỉ cần đăng nhập) và bọc riêng từng route cần permission. Menu trong `Layout.jsx` cũng lọc bằng `can(permission)` — thêm trang mới phải cập nhật **cả `App.jsx` lẫn `menuGroups` trong `Layout.jsx`**.
- **Kiểm tra quyền** luôn qua `const { can } = useAuth()` và hằng trong `api/permissions.js`, không viết chuỗi permission trực tiếp trong JSX.
- **Gọi API**: instance axios ở `api/client.js` tự gắn `Authorization` và `Accept-Language`, tự refresh khi 401 (gộp các request 401 song song vào một promise). Lỗi hiển thị cho người dùng luôn đi qua `errorMessage(error, fallback)` để dẹt lỗi ABP.
- **Không hardcode chuỗi hiển thị** — tất cả qua `t('...')`; key mới phải thêm vào **cả** `i18n/locales/vi.json` và `en.json` (hai file phải cùng cấu trúc key).
- **Enum** phải khớp số với backend: sửa enum trong `Domain/**` thì cập nhật `api/enums.js` và nhóm `enums.*` trong hai file locale.
- **Theme** không dùng màu cứng; lấy từ `theme.palette` / `ACCENT_COLORS` trong `theme/buildTheme.js`.

### Tầng dùng chung — bắt buộc dùng, không viết lại

Cuộc refactor tách tầng đã hoàn tất: mọi route trong `App.jsx` đều trỏ vào thư mục feature và dùng tầng dùng chung. **Đừng gọi `api/client.js` trực tiếp trong page nữa.**

| Tầng | Gồm |
|---|---|
| Gọi API | `api/index.js` re-export toàn bộ `api/resources/*`. Mỗi hàm trả về **payload đã bóc**, không phải response axios. Trong component tuyệt đối không có chuỗi `/api/...` |
| Hook | `usePagedList` (phân trang + tìm kiếm + chống response về trễ), `useLookup` (dropdown), `useNotice` (một banner cho cả màn), `useConfirm` (thay `window.confirm`) |
| Component | `DataTable`, `FormDialog`, `ConfirmDialog`, `NoticeBar`, `SearchField`, `PageHeader`, `StatCard`, `StatusPill`, `StatusChip`, `BuildingFilter`, `UserAvatar` |
| Định dạng | `utils/format.js` — `formatDate/formatDateTime/formatCurrency/toDateInput`. Nhận `language` làm tham số và tự bù múi giờ UTC cho timestamp thiếu hậu tố `Z`. `api/enums.js` chỉ còn `formatCompact` cho biểu đồ |

Mỗi màn hình nằm trong `pages/<feature>/`: một `<Feature>Page.jsx` chỉ lo bố cục và nối dây, một `use<Feature>.js` giữ toàn bộ state server, các `*Table/*Dialog/*Filters.jsx` và một module `.js` thuần cho quy tắc nghiệp vụ (`invoiceRules.js`, `ticketRules.js`, `permissionMatrix.js`, `apartmentRules.js`…). Thêm màn mới thì bám đúng khuôn đó.

---

## 4b. Quy ước code

Ngưỡng để review, không phải lỗi biên dịch. Vượt ngưỡng là lúc phải tự hỏi "cái này có phải hai việc không?"; trả lời "không, đúng là một việc" thì được chấp nhận.

| Đơn vị | Mềm | Cứng |
|---|---|---|
| File component React | 200 dòng | 300 dòng |
| Class C# | 250 dòng | 400 dòng |
| Hàm / method | 30 dòng | 50 dòng |
| Tham số | 4 | 6 (hơn nữa thì gom thành object/DTO) |
| Độ lồng nhau | 3 | 4 |

File thuần khai báo được miễn: hằng permission, JSON locale, cụm DTO, `OnModelCreating`, migration sinh tự động.

**Nguyên tắc**

1. Đặt tên sao cho không cần comment. Comment dành cho chữ **tại sao**, không mô tả lại code.
2. Một file một lý do để sửa. Màn hình vừa tải dữ liệu vừa dựng bảng vừa ôm bốn dialog là bốn lý do — tách ra.
3. Không code chết, không code comment lại "để dành". Git nhớ hộ rồi.
4. Trùng lặp rẻ hơn trừu tượng sai. Tách khi xuất hiện lần thứ ba, và chỉ khi ba chỗ đó thật sự là một việc.
5. Comment viết bằng **tiếng Anh**, câu đầy đủ. `TODO` phải kèm người chịu trách nhiệm và lý do.

**Đặt tên**

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Method async C# | hậu tố `Async` | `GetListAsync` |
| Domain service | `<Aggregate>Manager` | `InvoiceManager` |
| DTO vào / ra | `Create…Dto` / `Get…Input` — `<Thing>Dto` | `CreateInvitationsDto`, `InvitationDto` |
| File component | `PascalCase.jsx`, một default export trùng tên file | `InviteUsersDialog.jsx` |
| File hook | `useThing.js` | `usePagedList.js` |
| Prop sự kiện / hàm xử lý | `onEvent` / `handleEvent` | `onInvited` / `handleSubmit` |
| Boolean | đọc như một mệnh đề | `IsUsable`, `isExpired`, `canInvite` |

**Định dạng** do công cụ ép, không tranh luận: `npm run lint` + `npm run format:check` cho frontend, `.editorconfig` ở gốc repo + `dotnet format` cho backend. CI chạy cả bốn lệnh nên PR không theo quy ước sẽ đỏ.

---

## 5. Đa ngôn ngữ

Cả hai tầng đều có vi + en; ngôn ngữ mặc định là **vi**.

- Backend: `Domain/Localization/VBuilding/{vi,en}.json` (embedded resource). Code chỉ tham chiếu key: `L["InvalidUserNameOrPassword"]`. Culture lấy từ header `Accept-Language`, ảnh hưởng cả message lỗi lẫn file Excel sinh ra.
- Frontend: `i18n/locales/{vi,en}.json`, namespace duy nhất `translation`. Ngôn ngữ lưu ở `localStorage['vbuilding.lang']`, axios gửi lại qua `Accept-Language`.
- Thêm ngôn ngữ mới: copy 2 file json, đăng ký `LanguageInfo` trong `VBuildingDomainModule` và thêm vào `SUPPORTED_LANGUAGES` + `resources` trong `i18n/index.js`.

---

## 6. Những chỗ dễ sai

- Quên set `Jwt:Key` (≥ 32 ký tự) → host ném `AbpException` khi khởi động. Đây là chủ ý, không phải bug.
- Chạy `dotnet ef migrations add` từ thư mục sai → design-time factory không tìm thấy connection string.
- `ImportAppService` / `ReportAppService.BuildExcelAsync` là `[RemoteService(false)]` → **không** có ở `/api/app/...`; chỉ truy cập qua `/api/import/*` và `/api/reports/export`.
- Thêm trang nhưng quên `menuGroups` trong `Layout.jsx` → route chạy được nhưng không có mục menu.
- Thêm key i18n chỉ vào một file locale → ngôn ngữ còn lại hiển thị key thô.
- Sửa CORS: `App:CorsOrigins` trong `appsettings.json` là chuỗi CSV (mặc định `http://localhost:5173,http://localhost:4200`); chỉ khi thiếu hẳn key mới fallback về `http://localhost:5173`.
- Solution **chưa có project test nào**. `backend/test/` rỗng.

---

## 7. Bảng API tra nhanh

Bảng rút gọn — nguồn đầy đủ là Swagger tại `/swagger` và mục 7 của INDEX.md.

| Khu vực | Endpoint |
|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me` |
| Buildings | `/api/app/building` |
| Floors | `/api/app/floor`, `POST /api/app/floor/generate` |
| Apartments | `/api/app/apartment`, `/api/app/apartment/lookup/{buildingId}` |
| Residents | `/api/app/resident`, `POST /api/app/resident/{id}/account` |
| Vehicles | `/api/app/vehicle`, `GET /api/app/vehicle/by-plate-number?plateNumber=` |
| Fee types | `/api/app/fee-type` |
| Invoices | `/api/app/invoice`, `/summary`, `POST /generate`, `POST /{id}/record-payment`, `POST /{id}/cancel`, `/refresh-overdue`, và `DeletePaymentAsync(id, paymentId)` — xác nhận URL chính xác trên Swagger |
| Vụ việc | `/api/app/case`, `/board`, `/{id}`, `/{id}/next-statuses`, `/{id}/related-history`, `POST /{id}/{receive\|change-status\|set-priority\|record-verification\|assign\|set-eta\|schedule-next-update\|note\|resolve\|close\|reject\|escalate\|declare-emergency}` |
| Nhóm vấn đề | `/api/app/issue-group`, `/lookup` |
| Đính kèm | `POST /api/cases/{caseId}/attachments` (multipart), `GET /api/cases/{caseId}/attachments/{attachmentId}` |
| Invitations | `/api/app/invitation`, `POST /{id}/resend`, `POST /{id}/revoke`, `GET /by-token`, `POST /accept` |
| Reports | `/api/app/report/overview`, `GET /api/reports/export` |
| Appearance | `/api/app/user-preference` |
| Excel import | `GET /api/import/{apartments\|residents}/template`, `POST /api/import/{apartments\|residents}?buildingId=` |
| ABP modules | `/api/identity/users`, `/api/identity/roles`, `/api/permission-management/permissions`, `/api/multi-tenancy/tenants`, `/api/account/my-profile` |

---

## 8. Bảo trì tài liệu

Khi thay đổi cấu trúc (thêm/xoá/đổi tên file, entity, AppService, endpoint, route, permission), cập nhật `INDEX.md` trong cùng lần thay đổi. CLAUDE.md chỉ cần sửa khi **quy ước** thay đổi, không phải khi thêm file.
