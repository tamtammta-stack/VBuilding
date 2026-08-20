# VBuilding — Residential Building Management Platform (SaaS)

Built on **ABP Framework 10.5** (.NET 10) with a layered DDD architecture, React + MUI for the admin web, and multi-tenancy baked in from day one.

Current scope:

1. **Authentication & authorization** — JWT, roles, fine-grained permissions, multi-tenancy (using ABP's Identity / PermissionManagement / TenantManagement modules).
2. **Resident & apartment master data** — buildings, floors, apartments, residents, vehicles, pets, plus Excel import.
3. **English / Vietnamese** everywhere — UI, API messages and Excel templates.

## Structure

```
VBuilding/
├─ .github/workflows/ci.yml     Builds backend + frontend on every push/PR
├─ backend/
│  ├─ VBuilding.sln
│  ├─ common.props              Shared target framework + ABP version
│  ├─ Dockerfile, NuGet.Config, .editorconfig
│  ├─ src/
│  │  ├─ VBuilding.Domain/                 Entities, domain services, localization, data seeder
│  │  ├─ VBuilding.Application/            App services, DTOs, AutoMapper, permissions, Excel import
│  │  ├─ VBuilding.EntityFrameworkCore/    DbContext, migrations
│  │  ├─ VBuilding.HttpApi.Host/           Web API, JWT, Swagger, CORS
│  │  └─ VBuilding.DbMigrator/             Console app for migrations + seeding
│  └─ test/
└─ frontend/                    React 18 + Vite + MUI 5 + react-i18next (admin web)
```

Dependency flow: `Domain ← Application ← HttpApi.Host` and `Domain ← EntityFrameworkCore ← HttpApi.Host`. The domain layer knows nothing about EF Core or HTTP.

## Getting started

Requirements: **.NET 10 SDK**, **Node 20**, **SQL Server** (LocalDB is fine for development).

**1. Set the connection string** in `backend/src/VBuilding.DbMigrator/appsettings.json` and `backend/src/VBuilding.HttpApi.Host/appsettings.json`.

**2. Create the database and seed data:**

```bash
cd backend/src/VBuilding.EntityFrameworkCore
dotnet ef migrations add Initial            # only once
cd ../VBuilding.DbMigrator
dotnet run
```

**3. Run the API:**

```bash
cd backend/src/VBuilding.HttpApi.Host
dotnet run
```

Swagger: https://localhost:44300/swagger

**4. Run the admin web:**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and sign in with `admin` / `1q2w3E*` (leave the Tenant field empty).

> Before deploying: move `Jwt:Key` (32 characters minimum) to environment variables or User Secrets, and change the admin password.

## Authorization model

**Permissions** are declared in one place, `VBuildingPermissionDefinitionProvider`. App services simply add an attribute:

```csharp
[Authorize(VBuildingPermissions.Apartments.Create)]
public async Task<ApartmentDto> CreateAsync(CreateUpdateApartmentDto input)
```

Adding a permission means adding a constant and declaring it in the provider — the admin web's permission screen picks it up automatically, no UI changes needed.

**Multi-tenancy** relies on ABP's built-in support: entities implement `IMultiTenant`, `TenantId` is assigned automatically on insert, and every query is filtered by the current tenant. The tenant is resolved from a JWT claim.

**Default roles** (created by DbMigrator): `admin` (full access), `manager` (building operations and user management), `security` (read residents and vehicles), `technician` (read apartments), `resident` (resident app). Permissions can be adjusted directly on the *Roles & permissions* screen.

ABP also provides out of the box: soft delete, audit logging (who created/modified/deleted what and when), account lockout after repeated failed logins, and a consistent error contract for clients.

## Internationalization

Both layers ship with English and Vietnamese, and adding a language means adding files, not touching code.

**Backend** — every user-facing string lives in `VBuilding.Domain/Localization/VBuilding/{en,vi}.json`: permission names, business error messages, Excel template headers and the default floor name. Code only references keys:

```csharp
throw new UserFriendlyException(L["InvalidUserNameOrPassword"]);
throw new BusinessException(VBuildingDomainErrorCodes.PlateNumberAlreadyExists).WithData("0", plate);
```

The culture comes from the `Accept-Language` header, so the same endpoint returns Vietnamese or English messages — and the generated Excel templates follow suit. The Excel importer accepts both Vietnamese and English labels for status, gender and resident type, so a sheet filled in either language works.

**Frontend** — react-i18next with `src/i18n/locales/{en,vi}.json`. The language is detected from the browser on first visit, then remembered in `localStorage`; a switcher sits in the top bar and on the login screen. The axios client sends the selected language as `Accept-Language`, keeping server messages in sync with the UI.

**Adding a language** (e.g. Korean):

1. Copy `en.json` to `ko.json` in both `VBuilding.Domain/Localization/VBuilding/` and `frontend/src/i18n/locales/`, then translate the values.
2. Register it in `VBuildingDomainModule` (`options.Languages.Add(new LanguageInfo("ko", "ko", "한국어"))`) and in `frontend/src/i18n/index.js` (`SUPPORTED_LANGUAGES` plus the `resources` map).

## Resident & apartment module

Data tree: `Building → Floor → Apartment → Resident → Vehicle / Pet`.

- **Bulk generation** — `POST /api/app/floor/generate` creates floors and apartments across a range (floors 1→20, 8 units per floor, prefix `A` → `A01.01`...). Existing records are skipped, so it is safe to run repeatedly.
- **Excel import** — download a template from `/api/import/{apartments|residents}/template`, fill it in, and upload. Each failing row is reported with its row number, valid rows are still saved, and re-uploading the same file does not duplicate data.
- **Apartment status** stays in sync with occupancy: no residents → Vacant, any tenant resident → Renting, otherwise → Occupied. Moving a resident updates both the old and the new apartment.
- **Primary contact** — one per apartment; assigning a new one automatically clears the previous flag.
- **Vehicles** — plate numbers are normalized (uppercase, spaces/dashes stripped) and unique per tenant. `POST /api/app/vehicle/get-by-plate-number?plateNumber=` gives security staff a quick lookup at the gate.
- **Resident accounts** — `POST /api/app/resident/{id}/account` creates a user, assigns the `resident` role, and forces a password change on first login.

## API

ABP generates REST controllers from app services following the `/api/app/{service}/{method}` convention:

| Area | Endpoint |
|---|---|
| Authentication | `POST /api/auth/login`, `/api/auth/refresh`, `GET /api/auth/me` |
| Buildings | `/api/app/building` |
| Floors | `/api/app/floor`, `POST /api/app/floor/generate` |
| Apartments | `/api/app/apartment`, `/api/app/apartment/lookup/{buildingId}` |
| Residents | `/api/app/resident`, `POST /api/app/resident/{id}/account` |
| Vehicles | `/api/app/vehicle`, `/api/app/vehicle/get-by-plate-number` |
| Excel import | `/api/import/apartments`, `/api/import/residents` |
| Users, roles | `/api/identity/users`, `/api/identity/roles` *(ABP module)* |
| Permissions | `/api/permission-management/permissions` *(ABP module)* |
| Tenants | `/api/multi-tenancy/tenants` *(ABP module)* |
| Own profile | `/api/account/my-profile` *(ABP module)* |

## Technical notes

**Tokens**: `AuthController` issues JWTs carrying ABP's own claim types (`AbpClaimTypes`), so `ICurrentUser`, `ICurrentTenant` and `IPermissionChecker` all work as expected. This keeps the setup light and is sufficient for SPA and mobile clients. If full OAuth2 / OpenID Connect is needed later (third-party sign-in, issuing tokens to external systems), replace this controller with ABP's OpenIddict module.

**Versions**: ABP 10.5 ships packages for `net10.0` only, hence the .NET 10 target. To stay on .NET 9, lower `AbpVersion` in `common.props` to `9.x` and change `TargetFramework` accordingly.

**Not yet compiled**: the development machine currently has no .NET SDK installed, so this code has never been through `dotnet build`. Run `dotnet build backend/VBuilding.sln` once to restore packages and verify.

## Roadmap

The foundation is ready for the remaining Phase 2 modules: announcements, complaints/tickets with SLA, fees and invoices, and visitor management. Each new module only needs: an entity (`FullAuditedAggregateRoot`, `IMultiTenant`) → permission declarations → an app service → and ABP generates the API.
