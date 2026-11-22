using System.Net;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using VBuilding.Auth;
using VBuilding.Cases;
using VBuilding.EntityFrameworkCore;
using Volo.Abp;
using Volo.Abp.Account;
using Volo.Abp.AspNetCore.Authentication.JwtBearer;
using Volo.Abp.AspNetCore.ExceptionHandling;
using Volo.Abp.AspNetCore.MultiTenancy;
using Volo.Abp.AspNetCore.Mvc;
using Volo.Abp.AspNetCore.Serilog;
using Volo.Abp.Autofac;
using Volo.Abp.BlobStoring;
using Volo.Abp.BlobStoring.FileSystem;
using Volo.Abp.FeatureManagement;
using Volo.Abp.Identity;
using Volo.Abp.Identity.AspNetCore;
using Volo.Abp.Localization;
using Volo.Abp.Modularity;
using Volo.Abp.PermissionManagement.HttpApi;
using Volo.Abp.Security.Claims;
using Volo.Abp.SettingManagement;
using Volo.Abp.Swashbuckle;
using Volo.Abp.TenantManagement;
using Volo.Abp.VirtualFileSystem;

namespace VBuilding;

[DependsOn(
    typeof(AbpAutofacModule),
    typeof(AbpAspNetCoreMvcModule),
    typeof(AbpAspNetCoreMultiTenancyModule),
    typeof(AbpAspNetCoreAuthenticationJwtBearerModule),
    typeof(AbpAspNetCoreSerilogModule),
    typeof(AbpSwashbuckleModule),
    typeof(VBuildingApplicationModule),
    typeof(VBuildingEntityFrameworkCoreModule),
    typeof(AbpAccountHttpApiModule),
    typeof(AbpIdentityAspNetCoreModule),
    typeof(AbpIdentityHttpApiModule),
    typeof(AbpPermissionManagementHttpApiModule),
    typeof(AbpTenantManagementHttpApiModule),
    typeof(AbpFeatureManagementHttpApiModule),
    typeof(AbpSettingManagementHttpApiModule)
)]
public class VBuildingHttpApiHostModule : AbpModule
{
    public override void PreConfigureServices(ServiceConfigurationContext context)
    {
        // This is a pure API: JWT only, so the cookie scheme registered by Identity.AspNetCore is not needed.
        PreConfigure<AbpIdentityAspNetCoreOptions>(options =>
        {
            options.ConfigureAuthentication = false;
        });
    }

    public override void ConfigureServices(ServiceConfigurationContext context)
    {
        var configuration = context.Services.GetConfiguration();
        var hostingEnvironment = context.Services.GetHostingEnvironment();

        ConfigureAuthentication(context, configuration);
        ConfigureExceptionStatusCodes();
        ConfigureConventionalControllers();
        ConfigureSwagger(context);
        ConfigureCors(context, configuration);
        ConfigureLocalization();
        ConfigureBlobStoring(hostingEnvironment);

        if (hostingEnvironment.IsDevelopment())
        {
            Configure<AbpVirtualFileSystemOptions>(options =>
            {
                options.FileSets.ReplaceEmbeddedByPhysical<VBuildingDomainModule>(
                    Path.Combine(hostingEnvironment.ContentRootPath,
                        $"..{Path.DirectorySeparatorChar}VBuilding.Domain"));
            });
        }
    }

    private void ConfigureAuthentication(ServiceConfigurationContext context, IConfiguration configuration)
    {
        var jwt = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
                  ?? throw new AbpException("The Jwt section is missing from appsettings.json.");

        if (jwt.Key.IsNullOrWhiteSpace() || jwt.Key.Length < 32)
            throw new AbpException(
                "Jwt:Key must be set and at least 32 characters long. " +
                "Set it with: dotnet user-secrets set \"Jwt:Key\" \"<random string>\".");

        context.Services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));

        context.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                // Without this ASP.NET renames "sub" and "role" to the long WS-Federation URIs,
                // and ABP can no longer read the user id or the roles out of the token.
                options.MapInboundClaims = false;

                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwt.Issuer,
                    ValidAudience = jwt.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    ClockSkew = TimeSpan.FromMinutes(1),
                    NameClaimType = AbpClaimTypes.UserName,
                    RoleClaimType = AbpClaimTypes.Role
                };
            });
    }

    /// <summary>
    /// Maps the error codes used by AuthController onto real HTTP statuses. Without this
    /// every UserFriendlyException would reach the client as 403.
    /// </summary>
    private void ConfigureExceptionStatusCodes()
    {
        Configure<AbpExceptionHttpStatusCodeOptions>(options =>
        {
            options.Map("401", HttpStatusCode.Unauthorized);
            options.Map("403", HttpStatusCode.Forbidden);
            options.Map("423", HttpStatusCode.Locked);
        });
    }

    /// <summary>ABP generates REST controllers from app services: /api/app/{service}/{method}.</summary>
    private void ConfigureConventionalControllers()
    {
        Configure<AbpAspNetCoreMvcOptions>(options =>
        {
            options.ConventionalControllers.Create(typeof(VBuildingApplicationModule).Assembly);
        });
    }

    private void ConfigureSwagger(ServiceConfigurationContext context)
    {
        context.Services.AddAbpSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo { Title = "VBuilding API", Version = "v1" });
            options.DocInclusionPredicate((_, _) => true);
            options.CustomSchemaIds(type => type.FullName);

            // Microsoft.OpenApi 2.x: the security scheme and the reference to it are two distinct types.
            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description = "Nhập access token nhận được từ POST /api/auth/login"
            });

            // Swashbuckle 10 takes a factory per OpenApiDocument,
            // and the reference must point at that same document to be resolvable.
            options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                { new OpenApiSecuritySchemeReference("Bearer", document), new List<string>() }
            });
        });
    }

    private void ConfigureCors(ServiceConfigurationContext context, IConfiguration configuration)
    {
        var origins = configuration["App:CorsOrigins"]?
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(o => o.TrimEnd('/'))
            .ToArray() ?? new[] { "http://localhost:5173" };

        context.Services.AddCors(options =>
            options.AddDefaultPolicy(builder => builder
                .WithOrigins(origins)
                // Header ABP uses to tell clients the response follows the framework error format.
                .WithExposedHeaders("_AbpErrorFormat")
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials()));
    }

    private void ConfigureLocalization()
    {
        Configure<AbpLocalizationOptions>(options =>
        {
            options.DefaultResourceType = typeof(Localization.VBuildingResource);
        });
    }

    /// <summary>
    /// Case photos and videos land on the local disk under the content root. That is deliberate
    /// for the MVP: a single host, no external dependency to configure before the first run.
    /// Swapping in object storage is a change to this method alone.
    /// </summary>
    private void ConfigureBlobStoring(IHostEnvironment hostingEnvironment)
    {
        Configure<AbpBlobStoringOptions>(options =>
        {
            options.Containers.Configure<CaseAttachmentContainer>(container =>
            {
                container.UseFileSystem(fileSystem =>
                {
                    fileSystem.BasePath = Path.Combine(
                        hostingEnvironment.ContentRootPath, "App_Data", "case-attachments");
                });
            });
        });
    }

    public override void OnApplicationInitialization(ApplicationInitializationContext context)
    {
        var app = context.GetApplicationBuilder();
        var env = context.GetEnvironment();

        if (env.IsDevelopment())
        {
            app.UseDeveloperExceptionPage();
        }

        app.UseCorrelationId();
        app.UseStaticFiles();
        app.UseRouting();
        // CORS goes before anything that touches the database: otherwise a database outage fails
        // the preflight too, and the browser reports it as a CORS error instead of the real 500.
        app.UseCors();
        app.UseAuthentication();
        app.UseMultiTenancy();
        // After multi-tenancy, so the language settings it reads are the tenant's, not the host's.
        app.UseAbpRequestLocalization();
        // The unit of work must be open before authorization, otherwise every permission
        // lookup opens its own DbContext outside the request transaction.
        app.UseUnitOfWork();
        app.UseAuthorization();

        app.UseSwagger();
        app.UseAbpSwaggerUI(options =>
        {
            options.SwaggerEndpoint("/swagger/v1/swagger.json", "VBuilding API");
        });

        app.UseAbpSerilogEnrichers();
        app.UseConfiguredEndpoints();
    }
}
