# VBuilding — Residential Building Management Platform (SaaS)

Built on **ABP Framework 10.5** (.NET 10) with a layered DDD architecture, React + MUI for the admin web, and multi-tenancy baked in from day one.

Current scope:

1. **Authentication & authorization** — JWT, roles, fine-grained permissions, multi-tenancy (using ABP's Identity / PermissionManagement / TenantManagement modules).
2. **Resident & apartment master data** — buildings, floors, apartments, residents, vehicles, pets, plus Excel import.
3. **Fees & invoices** — fee catalogue, monthly invoice generation, payment collection.
4. **Maintenance** — tickets with priority-driven SLA, assignment, statuses and comments.
5. **Reports** — revenue by month, revenue structure, collection rate per building, Excel export.
6. **English / Vietnamese** everywhere — UI, API messages and Excel templates.
7. **Per-user appearance settings** — light/dark/system, accent colour, density, radius, font size.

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
dotnet ef migrations add Initial            # only on a fresh clone
cd ../VBuilding.DbMigrator
dotnet run
```

> After pulling changes that add entities, create the follow-up migration before running
> DbMigrator again, e.g. `dotnet ef migrations add Billing_Maintenance` and
> `dotnet ef migrations add UserInvitations`.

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

npm run lint          # ESLint, fails on warnings
npm run format        # Prettier over src/
```

Open http://localhost:5173 and sign in with `admin` / `1q2w3E*` (leave the Tenant field empty).

> `Jwt:Key` ships empty on purpose, so the host refuses to start until it is set:
> `dotnet user-secrets set "Jwt:Key" "<random string of 32+ characters>"`. Change the admin
> password before deploying too.

**5. (Optional) Point invitation emails at a mail server.** The `Settings` section of
`VBuilding.HttpApi.Host/appsettings.json` feeds ABP's setting system:

```json
"Settings": {
  "Abp.Mailing.DefaultFromAddress": "no-reply@vbuilding.local",
  "Abp.Mailing.Smtp.Host": "smtp.example.com",
  "Abp.Mailing.Smtp.Port": "587",
  "Abp.Mailing.Smtp.EnableSsl": "true",
  "Abp.Mailing.Smtp.UseDefaultCredentials": "false",
  "Abp.Mailing.Smtp.UserName": "no-reply@vbuilding.local",
  "VBuilding.Invitations.ClientUrl": "http://localhost:5173"
}
```

`ClientUrl` must be the address of the **admin web**, not the API — the invitation link is built
from it. `Abp.Mailing.Smtp.Password` is an encrypted setting, so set it through the
setting-management API rather than in the file. Without a reachable SMTP server the invitation
row is still created and the UI reports the delivery failure, so you can re-send later.

## Authorization model

**Permissions** are declared in one place, `VBuildingPermissionDefinitionProvider`. App services simply add an attribute:

```csharp
[Authorize(VBuildingPermissions.Apartments.Create)]
public async Task<ApartmentDto> CreateAsync(CreateUpdateApartmentDto input)
```

Adding a permission means adding a constant and declaring it in the provider — the admin web's permission screen picks it up automatically, no UI changes needed.

**Multi-tenancy** relies on ABP's built-in support: entities implement `IMultiTenant`, `TenantId` is assigned automatically on insert, and every query is filtered by the current tenant. The tenant is resolved from a JWT claim.

**Default roles** (created by DbMigrator): `admin` (full access), `manager` (building operations, billing, maintenance, reports and user management), `security` (read residents and vehicles, raise tickets), `technician` (read apartments, process tickets), `resident` (own invoices, raise tickets). Permissions can be adjusted directly on the *Roles & permissions* screen.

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

## Users, invitations and permissions

**User list** — accounts and pending invitations sit on two tabs of the same screen. Each row shows
the person's roles, whether the account is active and when they last signed in (recorded on the
Identity user as an ABP extension property, stamped by `/api/auth/login`). Rows can be selected for
bulk activate / deactivate / delete; the signed-in account is always excluded so an administrator
cannot lock themselves out.

**Invitations** — an administrator enters one or more addresses, picks a role and optionally a
building, and the server emails each person a link. Only the SHA-256 hash of the link's token is
stored, so a leaked database row cannot be turned back into a working link. Each address is created
in its own committed transaction and the result reports per-address outcomes, so one bad address
never sinks the batch. The recipient opens `/accept-invite?token=…`, chooses a user name and a
password, and lands in the tenant that invited them with the roles they were given. Pending
invitations can be re-sent (which issues a fresh token) or revoked.

**Role matrix** — *Roles & permissions* is a grid: one block per feature, one row per role, one
column per action, with a frozen first column and a sticky save bar that names the roles with
unsaved edits. Ticking a child action implies its parent, and clearing the parent clears the block.
Only the roles that actually changed are written back.

**Per-user permissions** — a drawer over the user list edits the grants attached to one account.
Permissions inherited from a role are shown switched on and locked, labelled with the role they come
from, because removing them means editing the role rather than the user. Quick actions clear
everything, grant everything, or copy another user's direct grants.

## Fees, maintenance and reports

**Fees** — the fee catalogue decides how each line is priced: a fixed amount, per m², per vehicle or per resident. `POST /api/app/invoice/generate` then produces one invoice per apartment for a billing period; apartments already billed for that period are skipped, so the job is safe to re-run. Invoice status is derived, never set by hand: it follows the amounts collected and the due date (Issued → Partly paid → Paid, or Overdue once the due date passes).

**Maintenance** — every ticket gets a deadline from its priority (Urgent 4h, High 24h, Normal 72h, Low 168h), which is what the SLA report measures. Tickets are grouped by floor on the board, can be assigned to a user, moved through statuses and commented on.

**Reports** — revenue by month, revenue split by fee type, collection rate per building and maintenance SLA figures, all for one year and optionally one building. `GET /api/reports/export` returns the same data as a three-sheet Excel workbook.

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
| Fee types | `/api/app/fee-type` |
| Invoices | `/api/app/invoice`, `/api/app/invoice/summary`, `POST /api/app/invoice/generate` |
| Payments | `POST /api/app/invoice/{id}/record-payment`, `POST /api/app/invoice/{id}/cancel` |
| Maintenance | `/api/app/maintenance`, `/api/app/maintenance/grouped-by-floor`, `/api/app/maintenance/summary` |
| Ticket actions | `POST /api/app/maintenance/{id}/{assign\|change-status\|comment}` |
| Reports | `/api/app/report/overview`, `GET /api/reports/export` |
| Appearance | `/api/app/user-preference` |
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
