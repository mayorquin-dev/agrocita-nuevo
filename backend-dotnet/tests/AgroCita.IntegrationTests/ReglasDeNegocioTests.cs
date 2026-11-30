using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using AgroCita.IntegrationTests.Infraestructura;

namespace AgroCita.IntegrationTests;

public class ReglasDeNegocioTests(AgroCitaApiFactory api) : IClassFixture<AgroCitaApiFactory>
{
    [Fact]
    public async Task ElPlanBasicoNoPermiteMasDeTresTecnicos()
    {
        using var admin = await api.ClienteDeAsync(Cuentas.AdminAgroServicios);
        HttpResponseMessage? respuesta = null;

        for (var i = 1; i <= 4; i++)
        {
            respuesta = await admin.PostAsJsonAsync("/api/tecnicos", new
            {
                nombre = "Técnico",
                apellido = $"Prueba{i}",
                email = $"tecnico{i}@agroservicios.hn",
                telefono = $"9999000{i}",
                especialidad = "Café",
                passwordTemporal = "Tecnico2026*"
            });

            if (i <= 3)
            {
                Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
            }
        }

        Assert.Equal(HttpStatusCode.Conflict, respuesta!.StatusCode);
        var detalle = (await respuesta.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("detail").GetString();
        Assert.Contains("3 técnicos", detalle);
    }

    [Fact]
    public async Task UnaOrganizacionConLaSuscripcionSuspendidaNoPuedeOperar()
    {
        using var superAdmin = await api.ClienteDeAsync(Cuentas.SuperAdmin);
        using var admin = await api.ClienteDeAsync(Cuentas.AdminAgroServicios);
        using var otraEmpresa = await api.ClienteDeAsync(Cuentas.AdminAgroConsulta);

        var empresas = await superAdmin.GetFromJsonAsync<JsonElement>("/api/admin/empresas");
        var suscripcion = empresas.GetProperty("items").EnumerateArray()
            .Single(e => e.GetProperty("nombre").GetString() == "AgroServicios")
            .GetProperty("suscripcionId").GetInt32();

        var suspender = await superAdmin.PatchAsJsonAsync($"/api/admin/suscripciones/{suscripcion}/estado", new { estado = "Suspendida" });
        Assert.Equal(HttpStatusCode.OK, suspender.StatusCode);

        try
        {
            Assert.Equal(HttpStatusCode.Forbidden, (await admin.GetAsync("/api/tecnicos")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await otraEmpresa.GetAsync("/api/tecnicos")).StatusCode);
        }
        finally
        {
            await superAdmin.PatchAsJsonAsync($"/api/admin/suscripciones/{suscripcion}/estado", new { estado = "Activa" });
        }

        Assert.Equal(HttpStatusCode.OK, (await admin.GetAsync("/api/tecnicos")).StatusCode);
    }

    [Fact]
    public async Task UnaVisitaNoPuedeRetrocederDeEstado()
    {
        using var tecnico = await api.ClienteDeAsync(Cuentas.Tecnico);

        var visitas = await tecnico.GetFromJsonAsync<JsonElement>("/api/visitas/mias");
        var confirmada = visitas.EnumerateArray().First(v => v.GetProperty("estado").GetString() == "Confirmada").GetProperty("id").GetInt32();
        var completada = visitas.EnumerateArray().First(v => v.GetProperty("estado").GetString() == "Completada").GetProperty("id").GetInt32();

        var retroceder = await tecnico.PatchAsJsonAsync($"/api/visitas/{confirmada}/estado", new { estado = "Pendiente" });
        Assert.Equal(HttpStatusCode.Conflict, retroceder.StatusCode);

        var cancelarCompletada = await tecnico.PatchAsJsonAsync($"/api/visitas/{completada}/estado", new { estado = "Cancelada", motivo = "Prueba" });
        Assert.Equal(HttpStatusCode.Conflict, cancelarCompletada.StatusCode);
    }
}
