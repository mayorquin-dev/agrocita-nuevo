using System.Net;
using System.Net.Http.Headers;
using AgroCita.IntegrationTests.Infraestructura;
using Npgsql;

namespace AgroCita.IntegrationTests;

/// <summary>
/// Las fotos, firmas y logos se guardan en PostgreSQL (tabla "Archivo") y no en el disco del servidor,
/// para que no se pierdan en cada despliegue.
/// </summary>
public class ArchivosTests(AgroCitaApiFactory api) : IClassFixture<AgroCitaApiFactory>
{
    private static readonly byte[] PngDePrueba = Convert.FromBase64String(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");

    private async Task<long> ContarAsync(string carpeta)
    {
        await using var conexion = new NpgsqlConnection(api.CadenaConexion);
        await conexion.OpenAsync();
        await using var comando = new NpgsqlCommand("""SELECT COUNT(*) FROM "Archivo" WHERE "Clave" LIKE $1""", conexion);
        comando.Parameters.Add(new NpgsqlParameter { Value = carpeta + "/%" });
        return (long)(await comando.ExecuteScalarAsync())!;
    }

    [Fact]
    public async Task LasFirmasDeLosDatosDeDemostracionQuedanEnLaBaseDeDatos()
    {
        Assert.True(await ContarAsync("firmas") > 0);
    }

    [Fact]
    public async Task ElLogoSeGuardaSeLeeYSeBorraDeLaBaseDeDatos()
    {
        using var admin = await api.ClienteDeAsync(Cuentas.AdminAgroConsulta);

        using var formulario = new MultipartFormDataContent();
        var archivo = new ByteArrayContent(PngDePrueba);
        archivo.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        formulario.Add(archivo, "archivo", "logo.png");

        Assert.Equal(HttpStatusCode.OK, (await admin.PostAsync("/api/empresa/logo", formulario)).StatusCode);
        Assert.Equal(1, await ContarAsync("logos"));
        Assert.Equal(PngDePrueba, await admin.GetByteArrayAsync("/api/empresa/logo"));

        Assert.Equal(HttpStatusCode.OK, (await admin.DeleteAsync("/api/empresa/logo")).StatusCode);
        Assert.Equal(0, await ContarAsync("logos"));
        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync("/api/empresa/logo")).StatusCode);
    }
}
