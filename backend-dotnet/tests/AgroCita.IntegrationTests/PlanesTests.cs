using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using AgroCita.IntegrationTests.Infraestructura;

namespace AgroCita.IntegrationTests;

/// <summary>
/// Cada plan trae sus funciones: AgroServicios tiene el plan Básico y AgroConsulta el Empresarial.
/// </summary>
public class PlanesTests(AgroCitaApiFactory api) : IClassFixture<AgroCitaApiFactory>
{
    private static readonly string[] FuncionesProfesional =
        ["Recetas", "Indicadores", "Trazabilidad", "ExportarExcel", "LogoPropio"];

    [Fact]
    public async Task LaSesionDiceElPlanYSusFunciones()
    {
        using var basico = await api.ClienteDeAsync(Cuentas.AdminAgroServicios);
        using var empresarial = await api.ClienteDeAsync(Cuentas.AdminAgroConsulta);

        var yoBasico = await basico.GetFromJsonAsync<JsonElement>("/api/auth/me");
        Assert.Equal("Básico", yoBasico.GetProperty("plan").GetString());
        Assert.Equal(0, yoBasico.GetProperty("funciones").GetArrayLength());

        var yoEmpresarial = await empresarial.GetFromJsonAsync<JsonElement>("/api/auth/me");
        Assert.Equal("Empresarial", yoEmpresarial.GetProperty("plan").GetString());
        Assert.Equal(7, yoEmpresarial.GetProperty("funciones").GetArrayLength());

        var login = await api.CreateClient().PostAsJsonAsync("/api/auth/login",
            new { email = Cuentas.AdminAgroServicios.Email, password = Cuentas.AdminAgroServicios.Password });
        var usuario = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("usuario");
        Assert.Equal("Básico", usuario.GetProperty("plan").GetString());
    }

    [Theory]
    [InlineData("/api/indicadores", "Profesional")]
    [InlineData("/api/recetas", "Profesional")]
    [InlineData("/api/insumos", "Empresarial")]
    [InlineData("/api/auditoria", "Empresarial")]
    public async Task ElPlanBasicoNoIncluyeLasFuncionesDeLosOtrosPlanes(string ruta, string planNecesario)
    {
        using var basico = await api.ClienteDeAsync(Cuentas.AdminAgroServicios);

        var respuesta = await basico.GetAsync(ruta);

        Assert.Equal(HttpStatusCode.Forbidden, respuesta.StatusCode);
        var problema = await respuesta.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains($"plan {planNecesario}", problema.GetProperty("detail").GetString());
    }

    [Theory]
    [InlineData("/api/indicadores")]
    [InlineData("/api/recetas")]
    [InlineData("/api/insumos")]
    [InlineData("/api/auditoria")]
    public async Task ElPlanEmpresarialIncluyeTodo(string ruta)
    {
        using var empresarial = await api.ClienteDeAsync(Cuentas.AdminAgroConsulta);

        Assert.Equal(HttpStatusCode.OK, (await empresarial.GetAsync(ruta)).StatusCode);
    }

    [Fact]
    public async Task ElSuperAdminVeYCambiaLasFuncionesDeUnPlan()
    {
        using var superAdmin = await api.ClienteDeAsync(Cuentas.SuperAdmin);

        var planes = await superAdmin.GetFromJsonAsync<JsonElement>("/api/admin/planes");
        var profesional = planes.EnumerateArray().Single(p => p.GetProperty("nombre").GetString() == "Profesional");
        Assert.Equal(
            FuncionesProfesional,
            profesional.GetProperty("funciones").EnumerateArray().Select(f => f.GetString()!));

        var invalida = await superAdmin.PostAsJsonAsync("/api/admin/planes", new
        {
            nombre = "Plan con error",
            precioMensual = 100,
            funciones = new[] { "Teletransporte" }
        });
        Assert.Equal(HttpStatusCode.BadRequest, invalida.StatusCode);

        var creado = await superAdmin.PostAsJsonAsync("/api/admin/planes", new
        {
            nombre = "Solo indicadores",
            precioMensual = 900,
            funciones = new[] { "Indicadores" }
        });
        Assert.Equal(HttpStatusCode.Created, creado.StatusCode);
        var plan = await creado.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(["Indicadores"], plan.GetProperty("funciones").EnumerateArray().Select(f => f.GetString()!));
    }
}
