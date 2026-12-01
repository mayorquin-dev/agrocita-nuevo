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
    [Fact]
    public async Task AlCerrarLaVisitaConFirmaLaSolicitudQuedaAtendida()
    {
        using var tecnico = await api.ClienteDeAsync(Cuentas.Tecnico);
        using var admin = await api.ClienteDeAsync(Cuentas.AdminAgroConsulta);

        // Una solicitud pendiente de los datos de demostración, con una visita nueva para el técnico.
        var pendientes = await admin.GetFromJsonAsync<JsonElement>("/api/solicitudes?estado=Pendiente");
        var solicitudId = pendientes.GetProperty("items").EnumerateArray().First().GetProperty("id").GetInt32();
        var tecnicos = await admin.GetFromJsonAsync<JsonElement>("/api/tecnicos");
        var lista = tecnicos.ValueKind == JsonValueKind.Array ? tecnicos : tecnicos.GetProperty("items");
        var tecnicoId = lista.EnumerateArray().First(t => t.GetProperty("email").GetString() == Cuentas.Tecnico.Email).GetProperty("id").GetInt32();

        var creada = await admin.PostAsJsonAsync("/api/visitas", new { solicitudId, tecnicoId, fechaProgramada = DateTime.UtcNow.AddDays(200).Date.AddHours(15) });
        Assert.True(creada.IsSuccessStatusCode, await creada.Content.ReadAsStringAsync());
        var id = (await creada.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        Assert.Equal(HttpStatusCode.OK, (await tecnico.PatchAsJsonAsync($"/api/visitas/{id}/estado", new { estado = "Confirmada" })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await tecnico.PatchAsJsonAsync($"/api/visitas/{id}/estado", new { estado = "EnProceso" })).StatusCode);
        var informe = await tecnico.PostAsJsonAsync($"/api/visitas/{id}/informe", new
        {
            observaciones = "Recorrido completo del lote.",
            diagnostico = "Cultivo sano.",
            recomendaciones = "Mantener el plan de fertilización."
        });
        Assert.True(informe.IsSuccessStatusCode, await informe.Content.ReadAsStringAsync());

        var cierre = await tecnico.PostAsJsonAsync($"/api/visitas/{id}/cerrar", new { firmaPng = FirmaPng, firmadoPor = "María López" });
        Assert.True(cierre.IsSuccessStatusCode, await cierre.Content.ReadAsStringAsync());

        var solicitud = await admin.GetFromJsonAsync<JsonElement>($"/api/solicitudes/{solicitudId}");
        Assert.Equal("Atendida", solicitud.GetProperty("estado").GetString());
    }

    private const string FirmaPng = "iVBORw0KGgoAAAANSUhEUgAAAKAAAAA8CAIAAABuCSZCAAACEUlEQVR4nO2b25aDIAxFof//z/aBLtZMtcglIcnx7Id5mSpJdhCrNB/HkQguL+sAiC4UDA4Fg0PB4FAwOBQMDgWDQ8HgUDA4FAwOBYNDweBQMDg2gnPO9W8Ucs6xAi7k/a8Lv8oU4n1lxJgLu2fweRL4nxaXMfsPu7BPcKMonovVmLshNG8SfC7E11XOZ6Uu7R7HEUjzjjW4PQl+/cucntg8x19QF3xbAp81GorKZwoFXcGdmXsr0Fw83rIoaAm+XXTbnzeszmIkfhIpqAgetXt5lElppGLwkMsnEvGxV3KzrYv46B40CwteT8mqKHrjGnetw0z2V2TDiGaNKzLS3KLbf0IPt/rhxvqMKL7SJKG499TCZGJtbSnPU027EGD3dNejrJw39NLl4RZ3QxjzgrcVSGMgJ3Yrin28/k0m6RdINn9vdisqrbz4KE4qjtFx/V94phHu5kc9afJvtyLW0P1HeqhO3Oegcwj0dLh3YUjv8jpZauvbT1stug1GEw5ttzLZ2UOvafvPq01/thh2K8PNHbc0GHum5ujPq7Wr8u9hDktzuy8T1W467exscLNttm4UFQhKgYZjYLuVHs0GP10R5+zyCXY7Qfh1Yfta/WS7CUNw+m3x4XYTjOB05ZJ2E5Lg9P+WkHYLCDdZpAHUDCZnKBgcCgaHgsGhYHAoGBwKBoeCwaFgcCgYHAoGh4LBeQMLmaEhQmyKjwAAAABJRU5ErkJggg==";
}
