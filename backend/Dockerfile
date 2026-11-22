# ---------- Build (shared by both runtime targets) ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY common.props NuGet.Config ./
COPY src/VBuilding.Domain/*.csproj              src/VBuilding.Domain/
COPY src/VBuilding.Application/*.csproj         src/VBuilding.Application/
COPY src/VBuilding.EntityFrameworkCore/*.csproj src/VBuilding.EntityFrameworkCore/
COPY src/VBuilding.HttpApi.Host/*.csproj        src/VBuilding.HttpApi.Host/
COPY src/VBuilding.DbMigrator/*.csproj          src/VBuilding.DbMigrator/
COPY src/VBuilding.PostgreSqlMigrations/*.csproj src/VBuilding.PostgreSqlMigrations/
RUN dotnet restore src/VBuilding.HttpApi.Host/VBuilding.HttpApi.Host.csproj \
 && dotnet restore src/VBuilding.DbMigrator/VBuilding.DbMigrator.csproj

COPY . .
RUN dotnet publish src/VBuilding.HttpApi.Host/VBuilding.HttpApi.Host.csproj -c Release -o /app/api      --no-restore \
 && dotnet publish src/VBuilding.DbMigrator/VBuilding.DbMigrator.csproj     -c Release -o /app/migrator --no-restore

# ---------- Runtime: DbMigrator (run once per deploy, then exits) ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS migrator
WORKDIR /app
COPY --from=build /app/migrator .
ENTRYPOINT ["dotnet", "VBuilding.DbMigrator.dll"]

# ---------- Runtime: API (default target) ----------
# Must stay the last stage: hosts that build without --target (Railway, Render) use the final stage.
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS api
WORKDIR /app
COPY --from=build /app/api .
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
ENTRYPOINT ["dotnet", "VBuilding.HttpApi.Host.dll"]
