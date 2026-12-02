using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using AgroCita.IntegrationTests.Infraestructura;

namespace AgroCita.IntegrationTests;

public class CambiarContrasenaTests(AgroCitaApiFactory api) : IClassFixture<AgroCitaApiFactory>
{
    private async Task<HttpStatusCode> EntrarAsync(string email, string password)
    {
        using var cliente = api.CreateClient();
        return (await cliente.PostAsJsonAsync("/api/auth/login", new { email, password })).StatusCode;
    }

    [Fact]
    public async Task ElUsuarioCambiaSuContrasenaYSoloEntraConLaNueva()
    {
        using var tecnico = await api.ClienteDeAsync(Cuentas.Tecnico);

        var respuesta = await tecnico.PostAsJsonAsync("/api/auth/cambiar-contrasena",
            new { passwordActual = Cuentas.Tecnico.Password, passwordNueva = "NuevaClave2026" });

        Assert.Equal(HttpStatusCode.NoContent, respuesta.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await EntrarAsync(Cuentas.Tecnico.Email, Cuentas.Tecnico.Password));
        Assert.Equal(HttpStatusCode.OK, await EntrarAsync(Cuentas.Tecnico.Email, "NuevaClave2026"));
    }

    [Theory]
    [InlineData("ContrasenaEquivocada1", "NuevaClave2026", "passwordActual")]
    [InlineData(null, "corta", "passwordNueva")]
    [InlineData(null, "sinmayusculas2026", "passwordNueva")]
    [InlineData(null, "Productor123*", "passwordNueva")]
    public async Task RechazaLaContrasenaActualIncorrectaYLasNuevasDebiles(string? actual, string nueva, string campo)
    {
        using var productora = await api.ClienteDeAsync(Cuentas.Productora);

        var respuesta = await productora.PostAsJsonAsync("/api/auth/cambiar-contrasena",
            new { passwordActual = actual ?? Cuentas.Productora.Password, passwordNueva = nueva });

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        var problema = await respuesta.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(problema.GetProperty("errors").TryGetProperty(campo, out _), await respuesta.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.OK, await EntrarAsync(Cuentas.Productora.Email, Cuentas.Productora.Password));
    }

    [Fact]
    public async Task SinSesionNoSePuedeCambiar()
    {
        using var cliente = api.CreateClient();

        var respuesta = await cliente.PostAsJsonAsync("/api/auth/cambiar-contrasena",
            new { passwordActual = "x", passwordNueva = "NuevaClave2026" });

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }
}
