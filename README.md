# VBuilding — Nền tảng quản lý tòa nhà (SaaS)

Xây trên **ABP Framework 10.5** (.NET 10) theo kiến trúc DDD phân lớp, React + MUI cho Admin Web, thiết kế multi-tenant ngay từ đầu.

Phạm vi hiện tại:

1. **Xác thực & phân quyền** — JWT, vai trò, quyền chi tiết, multi-tenant (dùng module Identity / PermissionManagement / TenantManagement của ABP).
2. **Master data cư dân – căn hộ** — tòa nhà, tầng, căn hộ, nhân khẩu, xe, thú cưng, kèm nhập liệu từ Excel.

## Cấu trúc

```
VBuilding/
├─ .github/workflows/ci.yml     Build backend + frontend trên mỗi push/PR
├─ backend/
│  ├─ VBuilding.sln
│  ├─ common.props              TargetFramework + phiên bản ABP dùng chung
│  ├─ Dockerfile, NuGet.Config, .editorconfig
│  ├─ src/
│  │  ├─ VBuilding.Domain/                 Entity, domain service, localization, data seeder
│  │  ├─ VBuilding.Application/            AppService, DTO, AutoMapper, permission, import Excel
│  │  ├─ VBuilding.EntityFrameworkCore/    DbContext, migrations
│  │  ├─ VBuilding.HttpApi.Host/           Web API, JWT, Swagger, CORS
│  │  └─ VBuilding.DbMigrator/             Console chạy migration + seed
│  └─ test/
└─ frontend/                    React 18 + Vite + MUI 5 (Admin Web)
```

Luồng phụ thuộc: `Domain ← Application ← HttpApi.Host`, `Domain ← EntityFrameworkCore ← HttpApi.Host`. Tầng Domain không biết gì về EF Core hay HTTP.

## Chạy lần đầu

Yêu cầu: **.NET 10 SDK**, **Node 20**, **SQL Server** (LocalDB là đủ cho dev).

**1. Cấu hình chuỗi kết nối** trong `backend/src/VBuilding.DbMigrator/appsettings.json` và `backend/src/VBuilding.HttpApi.Host/appsettings.json`.

**2. Tạo database + dữ liệu mẫu:**

```bash
cd backend/src/VBuilding.EntityFrameworkCore
dotnet ef migrations add Initial            # chỉ chạy một lần
cd ../VBuilding.DbMigrator
dotnet run
```

**3. Chạy API:**

```bash
cd backend/src/VBuilding.HttpApi.Host
dotnet run
```

Swagger: https://localhost:44300/swagger

**4. Chạy Admin Web:**

```bash
cd frontend
npm install
npm run dev
```

Mở http://localhost:5173. Đăng nhập `admin` / `1q2w3E*` (để trống ô Tenant).

> Trước khi deploy: đổi `Jwt:Key` (tối thiểu 32 ký tự) qua biến môi trường hoặc User Secrets, và đổi mật khẩu admin.

## Kiến trúc phân quyền

**Quyền (permission)** khai báo tập trung trong `VBuildingPermissionDefinitionProvider`. AppService chỉ cần gắn thuộc tính:

```csharp
[Authorize(VBuildingPermissions.Apartments.Create)]
public async Task<ApartmentDto> CreateAsync(CreateUpdateApartmentDto input)
```

Thêm quyền mới = thêm hằng số + khai báo trong provider; màn hình phân quyền của Admin Web tự hiển thị, không phải sửa UI.

**Multi-tenant** dùng cơ chế sẵn có của ABP: entity implement `IMultiTenant`, `TenantId` được gán tự động khi tạo và mọi truy vấn tự lọc theo tenant đang đăng nhập. Tenant lấy từ claim trong JWT.

**Vai trò mặc định** (tạo bởi DbMigrator): `admin` (toàn quyền), `manager` (vận hành tòa nhà, quản lý người dùng), `security` (xem cư dân/xe), `technician` (xem căn hộ), `resident` (app cư dân). Sửa quyền trực tiếp trên màn hình *Vai trò & quyền*.

Ngoài ra ABP cung cấp sẵn: soft delete, audit log (ai tạo/sửa/xóa, lúc nào), khóa tài khoản sau nhiều lần sai mật khẩu, và chuẩn hóa lỗi trả về cho client.

## Module cư dân – căn hộ

Cây dữ liệu: `Tòa nhà → Tầng → Căn hộ → Cư dân → Xe / Thú cưng`.

- **Sinh hàng loạt** — `POST /api/app/floor/generate` tạo nhanh tầng và căn hộ theo dải (tầng 1→20, 8 căn/tầng, tiền tố `A` → `A01.01`...). Bản ghi đã tồn tại được bỏ qua nên chạy lại nhiều lần vẫn an toàn.
- **Nhập Excel** — tải file mẫu từ `/api/import/{apartments|residents}/template`, điền rồi upload. Mỗi dòng lỗi được trả về kèm số dòng, dòng hợp lệ vẫn được lưu, chạy lại cùng file không nhân đôi dữ liệu.
- **Trạng thái căn hộ** tự đồng bộ theo nhân khẩu: hết người → Trống, có người thuê → Cho thuê, còn lại → Đang ở. Chuyển cư dân sang căn khác thì cả căn cũ và căn mới đều cập nhật.
- **Liên hệ chính** — mỗi căn chỉ một người; gán người mới thì tự bỏ cờ người cũ.
- **Xe** — biển số chuẩn hóa (viết hoa, bỏ khoảng trắng/dấu gạch) và duy nhất trong tenant; `POST /api/app/vehicle/get-by-plate-number?plateNumber=` cho bảo vệ tra cứu ở cổng.
- **Tài khoản cư dân** — `POST /api/app/resident/{id}/account` tạo user, gán vai trò `resident`, bắt đổi mật khẩu ở lần đăng nhập đầu.

## API

ABP tự sinh REST controller từ AppService theo quy ước `/api/app/{service}/{method}`:

| Nhóm | Endpoint |
|---|---|
| Đăng nhập | `POST /api/auth/login`, `/api/auth/refresh`, `GET /api/auth/me` |
| Tòa nhà | `/api/app/building` |
| Tầng | `/api/app/floor`, `POST /api/app/floor/generate` |
| Căn hộ | `/api/app/apartment`, `/api/app/apartment/lookup/{buildingId}` |
| Cư dân | `/api/app/resident`, `POST /api/app/resident/{id}/account` |
| Xe | `/api/app/vehicle`, `/api/app/vehicle/get-by-plate-number` |
| Nhập Excel | `/api/import/apartments`, `/api/import/residents` |
| Người dùng, vai trò | `/api/identity/users`, `/api/identity/roles` *(module ABP)* |
| Phân quyền | `/api/permission-management/permissions` *(module ABP)* |
| Tenant | `/api/multi-tenancy/tenants` *(module ABP)* |
| Hồ sơ cá nhân | `/api/account/my-profile` *(module ABP)* |

## Ghi chú kỹ thuật

**Token**: `AuthController` tự phát hành JWT mang đúng bộ claim của ABP (`AbpClaimTypes`), nên `ICurrentUser`, `ICurrentTenant` và `IPermissionChecker` hoạt động bình thường. Cách này nhẹ và đủ cho SPA/mobile. Khi cần OAuth2/OpenID Connect đầy đủ (đăng nhập bên thứ ba, cấp token cho hệ thống ngoài), thay controller này bằng module OpenIddict của ABP.

**Phiên bản**: ABP 10.5 chỉ phát hành package cho `net10.0`, nên solution target .NET 10. Nếu máy chỉ có .NET 9, hạ `AbpVersion` trong `common.props` xuống `9.x` và đổi `TargetFramework` tương ứng.

**Chưa biên dịch thử**: máy phát triển hiện không cài được .NET SDK nên toàn bộ code chưa qua `dotnet build`. Chạy `dotnet build backend/VBuilding.sln` lần đầu để restore package và xác nhận.

## Bước tiếp theo

Nền tảng đã sẵn cho các module còn lại của Phase 2: thông báo, phản ánh/ticket + SLA, phí & hóa đơn, khách ra vào. Mỗi module mới chỉ cần: thêm entity (`FullAuditedAggregateRoot`, `IMultiTenant`) → khai báo permission → viết AppService → ABP tự sinh API.
