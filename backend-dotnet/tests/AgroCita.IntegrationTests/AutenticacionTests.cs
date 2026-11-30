using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AgroCita.IntegrationTests.Infraestructura;

namespace AgroCita.IntegrationTests;

public class AutenticacionTests(AgroCitaApiFactory api) : IClassFixture<AgroCitaApiFactory>
{
    [Fact]
    public async Task ElLoginDevuelveUnTokenConElRolYLaEmpresa()
    {
        var token = new JwtSecurityTokenHandler().ReadJwtToken(await api.TokenAsync(Cuentas.AdminAgroConsulta));

        Assert.Equal("AdminEmpresa", token.Claims.Single(c => c.Type == "rol").Value);
        Assert.False(string.IsNullOrEmpty(token.Claims.Single(c => c.Type == "empresaId").Value));
    }

    [Fact]
    public async Task ConUnaContrasenaIncorrectaResponde401()
    {
        using var cliente = api.CreateClient();

        var respuesta = await cliente.PostAsJsonAsync("/api/auth/login",
            new { email = Cuentas.AdminAgroConsulta.Email, password = "NoEsLaClave1*" });

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }

    [Fact]
    public async Task ConDatosInvalidosDevuelveLosErroresPorCampo()
    {
        using var cliente = api.CreateClient();

        var respuesta = await cliente.PostAsJsonAsync("/api/auth/login", new { email = "correo-malo", password = "" });

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        var errores = (await respuesta.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.True(errores.TryGetProperty("email", out _));
        Assert.True(errores.TryGetProperty("password", out _));
    }

    [Fact]
    public async Task SinTokenOConUnTokenAlteradoResponde401()
    {
        using var cliente = api.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await cliente.GetAsync("/api/fincas")).StatusCode);

        cliente.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", await api.TokenAsync(Cuentas.Productora) + "x");
        Assert.Equal(HttpStatusCode.Unauthorized, (await cliente.GetAsync("/api/fincas")).StatusCode);
    }

    [Fact]
    public async Task ElProductorSeRegistraConElCodigoDeInvitacionDeSuOrganizacion()
    {
        using var cliente = api.CreateClient();
        var registro = new
        {
            codigoInvitacion = "AGROCONSU001",
            nombre = "Pedro",
            apellido = "Ruiz",
            dni = "0801199900077",
            telefono = "99990077",
            email = "pedro.ruiz@prueba.hn",
            password = "Pedro2026*"
        };

        var conCodigoFalso = await cliente.PostAsJsonAsync("/api/auth/registro-productor", registro with { codigoInvitacion = "XXXXXXXXXXXX" });
        Assert.Equal(HttpStatusCode.BadRequest, conCodigoFalso.StatusCode);

        var creado = await cliente.PostAsJsonAsync("/api/auth/registro-productor", registro);
        Assert.Equal(HttpStatusCode.Created, creado.StatusCode);

        var token = new JwtSecurityTokenHandler().ReadJwtToken(await api.TokenAsync(new Cuenta(registro.email, registro.password)));
        var empresaAdmin = new JwtSecurityTokenHandler().ReadJwtToken(await api.TokenAsync(Cuentas.AdminAgroConsulta));
        Assert.Equal("Productor", token.Claims.Single(c => c.Type == "rol").Value);
        Assert.Equal(empresaAdmin.Claims.Single(c => c.Type == "empresaId").Value, token.Claims.Single(c => c.Type == "empresaId").Value);
    }
}
