# Deploy VBuilding

VBuilding is two deployable pieces plus a database:

| Piece | What it is | Where it can live |
|---|---|---|
| `web` | React + Vite → static files in `dist/` | any static host or CDN |
| `api` | ABP .NET 10 app, `Dockerfile` target `api` | anything that runs a container |
| `migrator` | `DbMigrator` console app, `Dockerfile` target `migrator` | run once per deploy, then exits |
| database | SQL Server 2019+ | managed service or a container |

The frontend can be hosted anywhere. The API cannot — it needs a real process and a real SQL Server.

---

## 1. Picking a host

|  | **Azure** (App Service + Azure SQL) | **VPS** (Docker Compose) | **Railway / Render** |
|---|---|---|---|
| Cost / month | ~$25–70 (B1 App Service + Basic SQL) | ~$6–20 (one 2–4 GB VPS) | ~$10–25 + external SQL Server |
| Setup effort | Medium — resource group, SQL firewall, app settings | High — you install Docker, Nginx, certbot, backups | Low — connect repo, set env vars |
| Ongoing ops | Managed: patching, backups, failover included | All yours: OS updates, DB backups, TLS renewal | Managed platform, DB is your problem |
| SQL Server support | Native (Azure SQL) | Runs in a container; **licensing matters in production** | No managed SQL Server → needs Azure SQL or a VPS anyway |
| Scaling | Slider / autoscale rules | Buy a bigger box, or move to k8s | Automatic, per-service |
| Fits multi-tenant SaaS | Best — per-tenant DBs, elastic pools, geo-replication | Workable to a point, painful past a few dozen tenants | Fine early, DB becomes the constraint |
| Vendor lock-in | Moderate | None | Low (images are portable) |

**Recommendation for this project:** Azure. Not for brand loyalty — because SQL Server is the hard constraint. VBuilding is multi-tenant on ABP with SQL Server, and Azure SQL is the only one of these three that gives you managed SQL Server with per-tenant database support, point-in-time restore and elastic pools. On a VPS you carry the SQL Server licensing question and your own backups; on Railway/Render you end up renting SQL Server from somewhere else anyway, which erases most of the convenience.

Choose the **VPS** instead if this is still pre-revenue and cost dominates — the `docker-compose.yml` in the repo root brings the whole stack up on one box. Choose **Railway/Render** only if you want a demo URL today and will migrate later.

---

## 2. Production configuration

Committed `appsettings.json` no longer contains a JWT key. `Jwt:Key` is now empty and the app **refuses to start** without a real one — that is intentional. Override these with environment variables (`__` is the nesting separator in .NET):

| Env var | Example | Notes |
|---|---|---|
| `ConnectionStrings__Default` | `Server=...;Database=VBuilding;...` | needed by `api` **and** `migrator` |
| `Jwt__Key` | 48+ random chars | minimum 32; `openssl rand -base64 48` |
| `App__CorsOrigins` | `https://app.vbuilding.vn` | comma-separated, no trailing slash |
| `App__SelfUrl` | `https://api.vbuilding.vn` | public URL of the API |
| `ASPNETCORE_ENVIRONMENT` | `Production` | |

The frontend has no runtime config — `VITE_API_URL` is **baked in at build time**. Changing the API URL means rebuilding the frontend, not restarting it. In CI it comes from the repo variable `VITE_API_URL` (Settings → Secrets and variables → Actions → Variables).

Also change the seeded `admin` / `1q2w3E*` password on first login.

---

## 3. Cutting a release

Releases are tag-driven and independent of deployment:

```bash
git tag -a v0.1.0 -m "First release"
git push origin v0.1.0
```

`.github/workflows/release.yml` then publishes the API, the migrator and the frontend, zips each one, and creates a GitHub Release with auto-generated notes from the commits since the previous tag.

`.github/workflows/cd.yml` fires on the same tag and pushes three images to GHCR:

```
ghcr.io/tamtammta-stack/vbuilding/api:0.1.0
ghcr.io/tamtammta-stack/vbuilding/migrator:0.1.0
ghcr.io/tamtammta-stack/vbuilding/web:0.1.0
```

Pushing to `main` produces the same images tagged `main` and `latest`. The `deploy` job is deliberately disabled (`if: false`) until you pick a host — enable one block and flip the condition.

---

## 4. Deploying

### Option A — VPS with Docker Compose

```bash
ssh you@your-server
sudo mkdir -p /opt/vbuilding && cd /opt/vbuilding
git clone https://github.com/tamtammta-stack/VBuilding.git .

cp .env.example .env
nano .env                      # fill MSSQL_SA_PASSWORD, JWT_KEY, API_URL, CORS_ORIGINS

docker compose up -d db
docker compose run --rm migrator      # applies migrations + seeds
docker compose up -d api web
```

`api` listens on `127.0.0.1:8080`, `web` on `127.0.0.1:8081` — both loopback-only on purpose. Put Caddy or Nginx in front for TLS:

```
api.your-domain.com  { reverse_proxy 127.0.0.1:8080 }
app.your-domain.com  { reverse_proxy 127.0.0.1:8081 }
```

Then enable **Option A** in `cd.yml` and add the `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` secrets so pushes to `main` redeploy automatically.

> SQL Server in a container is fine for staging. For production check Microsoft's licensing terms, and set up `mssql-data` volume backups yourself — nobody else will.

### Option B — Azure

```bash
az group create -n vbuilding-rg -l southeastasia

# Managed SQL Server
az sql server create -g vbuilding-rg -n vbuilding-sql \
  -u sqladmin -p '<strong-password>' -l southeastasia
az sql db create -g vbuilding-rg -s vbuilding-sql -n VBuilding \
  --service-objective Basic
az sql server firewall-rule create -g vbuilding-rg -s vbuilding-sql \
  -n allow-azure --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0

# API as a container
az appservice plan create -g vbuilding-rg -n vbuilding-plan --is-linux --sku B1
az webapp create -g vbuilding-rg -p vbuilding-plan -n vbuilding-api \
  --deployment-container-image-name ghcr.io/tamtammta-stack/vbuilding/api:latest

az webapp config appsettings set -g vbuilding-rg -n vbuilding-api --settings \
  ASPNETCORE_ENVIRONMENT=Production \
  ConnectionStrings__Default="Server=tcp:vbuilding-sql.database.windows.net,1433;Database=VBuilding;User ID=sqladmin;Password=<strong-password>;Encrypt=True;" \
  Jwt__Key="$(openssl rand -base64 48)" \
  App__SelfUrl="https://vbuilding-api.azurewebsites.net" \
  App__CorsOrigins="https://app.your-domain.com"
```

Run the migrator once against the same connection string — from your machine, from Cloud Shell, or as an Azure Container Instance:

```bash
docker run --rm -e ConnectionStrings__Default="<same string>" \
  ghcr.io/tamtammta-stack/vbuilding/migrator:latest
```

Frontend on Azure Static Web Apps (or Vercel / Netlify / Cloudflare Pages — all equivalent here):

- build command `npm run build`, output `dist`, root `frontend`
- environment variable `VITE_API_URL=https://vbuilding-api.azurewebsites.net`
- add the resulting frontend domain to `App__CorsOrigins` on the API

Then enable **Option B** in `cd.yml`.

### Option C — Railway / Render

Point the service at `backend/Dockerfile` with target `api`, set the same environment variables, and attach an external SQL Server (Azure SQL works). Deploy the frontend as a second service from `frontend/Dockerfile`. Run the migrator as a one-off job before the first API start.

### Option D — Free trial (Render + Azure SQL free offer)

For seeing the app on the web at $0, not for customers. Everything sleeps when idle: the first request after a quiet spell can take 1–2 minutes (API wake-up, then database resume) and the very first login may time out once.

| Piece | Where | Limit that matters |
|---|---|---|
| database | Azure SQL, **free offer** (General Purpose serverless) | 100,000 vCore-seconds + 32 GB per month; pick *auto-pause until next month* when the allowance runs out, so it never bills |
| `api` | Render free web service (Docker), region Singapore | 512 MB RAM, sleeps after 15 min idle |
| `web` | Render free static site | — |

1. **Azure SQL.** Create a database with the free offer applied, region Southeast Asia, SQL authentication. Under *Networking*, add your own IP (for the migrator) and the outbound IPs Render lists for the `vbuilding-api` service (*Connect → Outbound*).
2. **Render.** *New → Blueprint*, pick this repo. `render.yaml` creates `vbuilding-api` and `vbuilding-web`; `Jwt__Key` is generated. Fill the prompted values:

   | Key | Value |
   |---|---|
   | `ConnectionStrings__Default` | `Server=tcp:<server>.database.windows.net,1433;Initial Catalog=VBuilding;User ID=<user>;Password=<pass>;Encrypt=True;TrustServerCertificate=False;Connection Timeout=60;` |
   | `App__SelfUrl` | `https://vbuilding-api.onrender.com` |
   | `App__CorsOrigins`, `Settings__VBuilding.Invitations.ClientUrl` | `https://vbuilding-web.onrender.com` |
   | `VITE_API_URL` (on `vbuilding-web`) | `https://vbuilding-api.onrender.com` |

   If Render appends a suffix to a service name, use the URLs it actually shows and redeploy both services.
3. **Migrate + seed**, once, from your machine:

   ```powershell
   $env:ConnectionStrings__Default = "<same connection string>"
   dotnet run --project backend\src\VBuilding.DbMigrator
   ```

4. Open the web URL, log in as `admin` / `1q2w3E*`, change the password.

Invitation e-mail will most likely not go out: free tiers commonly block outbound SMTP. Create users directly from the Users screen while trialling.

### Option E — Free, always on (postgresql branch: Render + Neon)

The `postgresql` branch is `main` with the database swapped for PostgreSQL, so the whole stack runs on free tiers with no card: API and web on Render, database on Neon. `main` keeps SQL Server for Azure SQL. How changes flow between the two branches is in CLAUDE.md, "Nhánh postgresql".

| Piece | Where | Limit that matters |
|---|---|---|
| database | Neon free tier, region Singapore | Small storage, plenty for testing; suspends when idle and resumes in about a second |
| `api` | Render free web service (Docker), deployed from `postgresql` | Sleeps after 15 min idle, first request then waits about 50 s |
| `web` | Render free static site, deployed from `postgresql` | — |

1. **Neon.** Create a project (region Singapore) and copy the connection string. Npgsql wants the key/value form, not the `postgresql://` URL:

   ```
   Host=<endpoint>.neon.tech;Database=neondb;Username=<user>;Password=<pass>;SSL Mode=Require
   ```

2. **Migrate + seed**, once per schema change, from your machine on the `postgresql` branch:

   ```powershell
   $env:ConnectionStrings__Default = "<Neon connection string>"
   dotnet run --project backend\src\VBuilding.DbMigrator
   ```

   `appsettings.secrets.json` beats environment variables. If yours holds main's Azure SQL string, rename it while running against Neon, or put the Neon string in it.

3. **Render.** `render.yaml` on this branch pins both services to `branch: postgresql`. In the dashboard, make sure the Blueprint (or each service, under *Settings → Build & Deploy*) also points at `postgresql`, then set `ConnectionStrings__Default` on `vbuilding-api` to the Neon string. The other values are the same as Option D.

4. Open the web URL, log in as `admin` / `1q2w3E*`, change the password, and create one account per tester from the Users screen.

Case attachments are stored on the container's disk and disappear on every redeploy, which is acceptable for testing only.

---

## 5. Deploy checklist

- [ ] `Jwt__Key` is 32+ characters and came from a random generator, not a keyboard
- [ ] Connection string lives in the host's secret store, never in a committed file
- [ ] `App__CorsOrigins` lists the real frontend domain only
- [ ] Frontend was rebuilt after `VITE_API_URL` changed
- [ ] Migrator ran and completed before the API started serving traffic
- [ ] Default `admin` password changed
- [ ] HTTPS terminates in front of the API; database port is not public
- [ ] Database backups are scheduled and a restore has been tested once
