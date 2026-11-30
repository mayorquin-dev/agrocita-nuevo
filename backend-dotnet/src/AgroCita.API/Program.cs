
using System.Text.Json.Serialization;
using AgroCita.Infrastructure;
using AgroCita.Infrastructure.Persistence.Context;
using AgroCita.Infrastructure.Persistence.Seed;
using AgroCita.Application;
using AgroCita.API.Extensions;
using AgroCita.API.Filters;
using AgroCita.API.Middleware;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services
    .AddControllers(options =>
    {
        options.Filters.Add<SuscripcionActivaFilter>();
        options.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
    })
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()))
    .ConfigureApiBehaviorOptions(options =>
        options.InvalidModelStateResponseFactory = context =>
            ErrorResponses.FromModelState(context.ModelState));

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? [];

builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()
        .WithExposedHeaders("Location")));

builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Components ??= new Microsoft.OpenApi.OpenApiComponents();

        document.Components.SecuritySchemes ??=
            new Dictionary<string, Microsoft.OpenApi.IOpenApiSecurityScheme>();

        document.Components.SecuritySchemes["Bearer"] =
            new Microsoft.OpenApi.OpenApiSecurityScheme
            {
                Type = Microsoft.OpenApi.SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "Introduce tu token JWT."
            };

        return Task.CompletedTask;
    });

    options.AddOperationTransformer((operation, context, cancellationToken) =>
    {
        var requiresAuthorization =
            context.Description.ActionDescriptor.EndpointMetadata
                .OfType<Microsoft.AspNetCore.Authorization.IAuthorizeData>()
                .Any();

        if (requiresAuthorization)
        {
            operation.Security ??=
                new List<Microsoft.OpenApi.OpenApiSecurityRequirement>();

            operation.Security.Add(
                new Microsoft.OpenApi.OpenApiSecurityRequirement
                {
                    {
                        new Microsoft.OpenApi.OpenApiSecuritySchemeReference(
                            "Bearer", context.Document),
                        new List<string>()
                    }
                });
        }

        return Task.CompletedTask;
    });
});

builder.Services.AddJwtAuthentication(builder.Configuration);

var app = builder.Build();

await DbInitializer.InitializeAsync(app.Services, app.Configuration);

app.MapGet("/", () => Results.Ok(new
{
    mensaje = "Bienvenido a AgroCita API",
    estado = "Funcionando",
    salud = "/api/salud",
    documentacion = app.Environment.IsDevelopment() ? "/scalar" : null
}));

app.MapGet("/api/salud", async (AgroCitaDbContext db, CancellationToken ct) =>
    await db.Database.CanConnectAsync(ct)
        ? Results.Ok(new { estado = "Funcionando", baseDeDatos = "Conectada" })
        : Results.Problem(
            "No fue posible conectar con PostgreSQL.",
            statusCode: StatusCodes.Status503ServiceUnavailable));

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.MapScalarApiReference();
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

app.UseHttpsRedirection();

app.UseCors();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program;
