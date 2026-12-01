namespace AgroCita.Domain.Entities;

public class Plan
{
    public int Id { get; set; }

    public string Nombre { get; set; } = string.Empty;

    public string? Descripcion { get; set; }

    public decimal PrecioMensual { get; set; }

    public int? MaxTecnicos { get; set; }

    public int? MaxProductores { get; set; }

    public bool Activo { get; set; }

    public FuncionPlan Funciones { get; set; }

    public bool Incluye(FuncionPlan funcion) => (Funciones & funcion) == funcion;
}

[Flags]
public enum FuncionPlan
{
    Ninguna = 0,
    Recetas = 1,
    Indicadores = 2,
    Trazabilidad = 4,
    ExportarExcel = 8,
    LogoPropio = 16,
    Inventario = 32,
    Auditoria = 64
}

public static class FuncionesPorPlan
{
    public const FuncionPlan Basico = FuncionPlan.Ninguna;

    public const FuncionPlan Profesional =
        FuncionPlan.Recetas | FuncionPlan.Indicadores | FuncionPlan.Trazabilidad |
        FuncionPlan.ExportarExcel | FuncionPlan.LogoPropio;

    public const FuncionPlan Empresarial = Profesional | FuncionPlan.Inventario | FuncionPlan.Auditoria;

    public static readonly IReadOnlyList<FuncionPlan> Todas =
    [
        FuncionPlan.Recetas, FuncionPlan.Indicadores, FuncionPlan.Trazabilidad, FuncionPlan.ExportarExcel,
        FuncionPlan.LogoPropio, FuncionPlan.Inventario, FuncionPlan.Auditoria
    ];

    public static string Etiqueta(FuncionPlan funcion) => funcion switch
    {
        FuncionPlan.Recetas => "las recetas y su seguimiento",
        FuncionPlan.Indicadores => "los indicadores",
        FuncionPlan.Trazabilidad => "la trazabilidad por cultivo",
        FuncionPlan.ExportarExcel => "la exportación a Excel",
        FuncionPlan.LogoPropio => "el logo propio en los informes",
        FuncionPlan.Inventario => "el inventario de insumos",
        FuncionPlan.Auditoria => "la auditoría de cambios",
        _ => funcion.ToString()
    };

    public static bool EsNombreValido(string nombre) =>
        Todas.Any(f => f.ToString().Equals(nombre, StringComparison.OrdinalIgnoreCase));

    public static FuncionPlan DesdeNombres(IEnumerable<string> nombres) =>
        Todas.Where(f => nombres.Any(n => f.ToString().Equals(n, StringComparison.OrdinalIgnoreCase)))
            .Aggregate(FuncionPlan.Ninguna, (acumulado, f) => acumulado | f);

    public static IReadOnlyList<string> Nombres(FuncionPlan funciones) =>
        Todas.Where(f => (funciones & f) == f).Select(f => f.ToString()).ToList();
}
