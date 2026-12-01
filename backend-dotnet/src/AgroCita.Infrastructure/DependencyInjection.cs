using Npgsql;

using AgroCita.Infrastructure.Persistence.Context;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using AgroCita.Application.Common.Interfaces;
using AgroCita.Infrastructure.Services.Security;
using AgroCita.Infrastructure.Persistence.Repositories;
using AgroCita.Application.Features.Auth.Login;
using AgroCita.Infrastructure.Services.Archivos;

namespace AgroCita.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration
            .GetConnectionString("DefaultConnection");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "No se encontró la cadena de conexión de PostgreSQL.");
        }

        services.AddDbContext<AgroCitaDbContext>(options =>
            options
                .UseNpgsql(connectionString, npgsql =>
                    npgsql.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery))
                .ConfigureWarnings(warnings => warnings.Ignore(
                    CoreEventId.PossibleIncorrectRequiredNavigationWithQueryFilterInteractionWarning,
                    CoreEventId.FirstWithoutOrderByAndFilterWarning,
                    CoreEventId.RowLimitingOperationWithoutOrderByWarning)));

        services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddScoped<IPasswordHashService, PasswordHashService>();
        services.AddScoped<IAuthenticationRepository, AuthenticationRepository>();

        // Por defecto los archivos van a PostgreSQL, así sobreviven a los despliegues (Render no tiene
        // disco persistente gratis). Con Almacenamiento:Tipo = Disco se guardan en Almacenamiento:Ruta.
        if (string.Equals(configuration["Almacenamiento:Tipo"], "Disco", StringComparison.OrdinalIgnoreCase))
        {
            services.AddSingleton<IFileStorage>(new LocalFileStorage(
                configuration["Almacenamiento:Ruta"] ??
                Path.Combine(Directory.GetCurrentDirectory(), "almacenamiento")));
        }
        else
        {
            services.AddSingleton(NpgsqlDataSource.Create(connectionString));
            services.AddSingleton<IFileStorage, BaseDeDatosFileStorage>();
        }
        services.AddSingleton<IExcelExporter, ClosedXmlExcelExporter>();
        services.AddSingleton<AgroCita.Application.Features.Informes.IInformePdfGenerator, QuestInformePdfGenerator>();

        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, CurrentUserService>();

        return services;
    }
}
