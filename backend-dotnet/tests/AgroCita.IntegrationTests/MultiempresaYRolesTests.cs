using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using AgroCita.IntegrationTests.Infraestructura;

namespace AgroCita.IntegrationTests;

public class MultiempresaYRolesTests(AgroCitaApiFactory api) : IClassFixture<AgroCitaApiFactory>
{
    [Fact]
    public async Task UnaOrganizacionNoVeLosDatosDeOtra()
    {
        using var agroConsulta = await api.ClienteDeAsync(Cuentas.AdminAgroConsulta);
        using var agroServicios = await api.ClienteDeAsync(Cuentas.AdminAgroServicios);

        var propios = await agroConsulta.GetFromJsonAsync<JsonElement>("/api/productores");
        var ajenos = await agroServicios.GetFromJsonAsync<JsonElement>("/api/productores");
        Assert.True(propios.GetProperty("total").GetInt32() > 0);
        Assert.Equal(0, ajenos.GetProperty("total").GetInt32());

        var idProductor = propios.GetProperty("items")[0].GetProperty("id").GetInt32();
        Assert.Equal(HttpStatusCode.NotFound, (await agroServicios.GetAsync($"/api/productores/{idProductor}")).StatusCode);

        var solicitudes = await agroConsulta.GetFromJsonAsync<JsonElement>("/api/solicitudes");
        var idSolicitud = solicitudes.GetProperty("items")[0].GetProperty("id").GetInt32();
        Assert.Equal(HttpStatusCode.NotFound, (await agroServicios.GetAsync($"/api/solicitudes/{idSolicitud}")).StatusCode);
    }

    [Fact]
    public async Task UnProductorNoVeLasFincasDeOtroProductor()
    {
        using var maria = await api.ClienteDeAsync(Cuentas.Productora);
        using var jose = await api.ClienteDeAsync(Cuentas.Productor2);

        var fincaDeMaria = (await maria.GetFromJsonAsync<JsonElement>("/api/fincas"))[0].GetProperty("id").GetInt32();

        Assert.Equal(HttpStatusCode.OK, (await maria.GetAsync($"/api/fincas/{fincaDeMaria}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await jose.GetAsync($"/api/fincas/{fincaDeMaria}")).StatusCode);
    }

    [Theory]
    [InlineData("productor", "/api/admin/empresas")]
    [InlineData("productor", "/api/indicadores")]
    [InlineData("tecnico", "/api/indicadores")]
    [InlineData("tecnico", "/api/productores")]
    [InlineData("admin", "/api/admin/planes")]
    public async Task CadaRolSoloEntraALoQueLeCorresponde(string rol, string ruta)
    {
        var cuenta = rol switch
        {
            "productor" => Cuentas.Productora,
            "tecnico" => Cuentas.Tecnico,
            _ => Cuentas.AdminAgroConsulta
        };
        using var cliente = await api.ClienteDeAsync(cuenta);

        Assert.Equal(HttpStatusCode.Forbidden, (await cliente.GetAsync(ruta)).StatusCode);
    }
}
