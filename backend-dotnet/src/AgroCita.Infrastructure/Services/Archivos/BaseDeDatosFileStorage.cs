using AgroCita.Application.Common.Interfaces;
using Npgsql;
using NpgsqlTypes;

namespace AgroCita.Infrastructure.Services.Archivos;

/// <summary>
/// Guarda los archivos en la tabla "Archivo" de PostgreSQL (Neon en producción).
/// Usa su propia conexión: cada archivo queda guardado al momento, fuera de la transacción
/// y de la auditoría del DbContext, igual que cuando se escribía en disco.
/// </summary>
public class BaseDeDatosFileStorage(NpgsqlDataSource baseDeDatos) : IFileStorage
{
    public async Task<string> GuardarAsync(
        Stream contenido, string carpeta, string extension, CancellationToken ct)
    {
        if (!LocalFileStorage.SegmentoValido().IsMatch(carpeta) || !LocalFileStorage.SegmentoValido().IsMatch(extension))
        {
            throw new ArgumentException("La carpeta o la extensión no son válidas.");
        }

        using var memoria = new MemoryStream();
        await contenido.CopyToAsync(memoria, ct);
        var bytes = memoria.ToArray();
        var clave = LocalFileStorage.NuevaClave(carpeta, extension);

        await using var comando = baseDeDatos.CreateCommand(
            """INSERT INTO "Archivo" ("Clave", "Contenido", "TamanoBytes", "FechaCreacion") VALUES ($1, $2, $3, $4)""");
        comando.Parameters.Add(new NpgsqlParameter { Value = clave });
        comando.Parameters.Add(new NpgsqlParameter { Value = bytes, NpgsqlDbType = NpgsqlDbType.Bytea });
        comando.Parameters.Add(new NpgsqlParameter { Value = bytes.Length });
        comando.Parameters.Add(new NpgsqlParameter { Value = DateTime.UtcNow, NpgsqlDbType = NpgsqlDbType.TimestampTz });
        await comando.ExecuteNonQueryAsync(ct);

        return clave;
    }

    public async Task<Stream?> AbrirAsync(string clave, CancellationToken ct)
    {
        if (!LocalFileStorage.EsClaveValida(clave))
        {
            throw new ArgumentException("La clave del archivo no es válida.");
        }

        await using var comando = baseDeDatos.CreateCommand("""SELECT "Contenido" FROM "Archivo" WHERE "Clave" = $1""");
        comando.Parameters.Add(new NpgsqlParameter { Value = clave });

        return await comando.ExecuteScalarAsync(ct) is byte[] bytes ? new MemoryStream(bytes, writable: false) : null;
    }

    public async Task EliminarAsync(string clave, CancellationToken ct)
    {
        if (!LocalFileStorage.EsClaveValida(clave))
        {
            return;
        }

        await using var comando = baseDeDatos.CreateCommand("""DELETE FROM "Archivo" WHERE "Clave" = $1""");
        comando.Parameters.Add(new NpgsqlParameter { Value = clave });
        await comando.ExecuteNonQueryAsync(ct);
    }
}
