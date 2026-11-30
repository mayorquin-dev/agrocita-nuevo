using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Npgsql;

namespace AgroCita.IntegrationTests.Infraestructura;

public class AgroCitaApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string VariableServidor = "AGROCITA_TEST_DB";

    private const string ServidorPorDefecto = "Host=localhost;Port=5432;Username=postgres;Password=postgres";

    private readonly string _baseDatos = $"agrocita_pruebas_{Guid.NewGuid():N}";

    private readonly string _almacenamiento = Path.Combine(Path.GetTempPath(), $"agrocita-pruebas-{Guid.NewGuid():N}");

    private static string Servidor =>
        Environment.GetEnvironmentVariable(VariableServidor) is { Length: > 0 } valor ? valor : ServidorPorDefecto;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:DefaultConnection", $"{Servidor};Database={_baseDatos}");
        builder.UseSetting("JwtSettings:SecretKey", "clave-solo-para-las-pruebas-de-integracion-de-agrocita");
        builder.UseSetting("Cors:AllowedOrigins:0", "http://localhost");
        builder.UseSetting("Seed:SuperAdminEmail", Cuentas.SuperAdmin.Email);
        builder.UseSetting("Seed:SuperAdminPassword", Cuentas.SuperAdmin.Password);
        builder.UseSetting("Seed:DemoData", "true");
        builder.UseSetting("Almacenamiento:Ruta", _almacenamiento);
    }

    public Task InitializeAsync() => Task.CompletedTask;

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();

        NpgsqlConnection.ClearAllPools();

        await using var conexion = new NpgsqlConnection($"{Servidor};Database=postgres");
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand($"DROP DATABASE IF EXISTS \"{_baseDatos}\" WITH (FORCE)", conexion);
        await comando.ExecuteNonQueryAsync();

        if (Directory.Exists(_almacenamiento))
        {
            Directory.Delete(_almacenamiento, recursive: true);
        }
    }

    public async Task<string> TokenAsync(Cuenta cuenta)
    {
        using var cliente = CreateClient();
        var respuesta = await cliente.PostAsJsonAsync("/api/auth/login", new { email = cuenta.Email, password = cuenta.Password });
        respuesta.EnsureSuccessStatusCode();

        var cuerpo = await respuesta.Content.ReadFromJsonAsync<JsonElement>();
        return cuerpo.GetProperty("token").GetString()!;
    }

    public async Task<HttpClient> ClienteDeAsync(Cuenta cuenta)
    {
        var cliente = CreateClient();
        cliente.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", await TokenAsync(cuenta));
        return cliente;
    }
}
