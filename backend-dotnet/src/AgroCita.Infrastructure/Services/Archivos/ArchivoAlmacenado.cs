namespace AgroCita.Infrastructure.Services.Archivos;

/// <summary>
/// Fotos, firmas y logos guardados en PostgreSQL (tabla "Archivo"), para que sobrevivan a los
/// despliegues en servidores sin disco persistente como Render.
/// </summary>
public class ArchivoAlmacenado
{
    public string Clave { get; set; } = string.Empty;

    public byte[] Contenido { get; set; } = [];

    public int TamanoBytes { get; set; }

    public DateTime FechaCreacion { get; set; }
}
