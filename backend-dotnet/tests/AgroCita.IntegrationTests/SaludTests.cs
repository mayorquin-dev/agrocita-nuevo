using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using AgroCita.IntegrationTests.Infraestructura;

namespace AgroCita.IntegrationTests;

public class SaludTests(AgroCitaApiFactory api) : IClassFixture<AgroCitaApiFactory>
{
    [Fact]
    public async Task LaRutaDeSaludConfirmaLaConexionConLaBaseDeDatos()
    {
        using var cliente = api.CreateClient();

        var respuesta = await cliente.GetFromJsonAsync<JsonElement>("/api/salud");

        Assert.Equal("Conectada", respuesta.GetProperty("baseDeDatos").GetString());
    }

    [Fact]
    public async Task FueraDeDesarrolloLaRaizNoAnunciaLaDocumentacion()
    {
        using var cliente = api.CreateClient();

        var respuesta = await cliente.GetFromJsonAsync<JsonElement>("/");

        Assert.Equal("/api/salud", respuesta.GetProperty("salud").GetString());
        Assert.Equal(JsonValueKind.Null, respuesta.GetProperty("documentacion").ValueKind);
    }

    [Fact]
    public async Task ElEndpointDeDiagnosticoYaNoExiste()
    {
        using var cliente = await api.ClienteDeAsync(Cuentas.AdminAgroConsulta);

        var respuesta = await cliente.GetAsync("/api/diagnostics/me");

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
    }
}
