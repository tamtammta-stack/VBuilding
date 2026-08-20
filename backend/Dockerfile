# Build
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY common.props NuGet.Config ./
COPY src/VBuilding.Domain/*.csproj              src/VBuilding.Domain/
COPY src/VBuilding.Application/*.csproj         src/VBuilding.Application/
COPY src/VBuilding.EntityFrameworkCore/*.csproj src/VBuilding.EntityFrameworkCore/
COPY src/VBuilding.HttpApi.Host/*.csproj        src/VBuilding.HttpApi.Host/
COPY src/VBuilding.DbMigrator/*.csproj          src/VBuilding.DbMigrator/
RUN dotnet restore src/VBuilding.HttpApi.Host/VBuilding.HttpApi.Host.csproj

COPY . .
RUN dotnet publish src/VBuilding.HttpApi.Host/VBuilding.HttpApi.Host.csproj -c Release -o /app --no-restore

# Runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "VBuilding.HttpApi.Host.dll"]
