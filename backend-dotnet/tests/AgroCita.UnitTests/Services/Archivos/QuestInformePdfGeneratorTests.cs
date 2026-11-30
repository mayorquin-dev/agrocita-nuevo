using System.Text;
using AgroCita.Application.Features.Informes;
using AgroCita.Infrastructure.Services.Archivos;

namespace AgroCita.UnitTests.Services.Archivos;

public class QuestInformePdfGeneratorTests
{
    private static InformePdfModelo Modelo(FirmaPdf? firma, int fotosNoDisponibles) => new(
        new EmpresaPdf("Cooperativa de prueba", "08019000000000", "22334455", "contacto@prueba.hn", null, null),
        1,
        "Finca El Paraíso",
        "Aldea Las Cañadas, Valle de Ángeles, Francisco Morazán",
        "María López",
        "Carlos Mejía",
        new DateTime(2026, 11, 30, 15, 0, 0, DateTimeKind.Utc),
        "Completada",
        "Sospecha de roya.",
        ["Café Lempira lote 1"],
        "Pústulas de roya en el tercio inferior.",
        "Roya con incidencia moderada.",
        "Fungicida cúprico.",
        new DateTime(2026, 11, 30, 18, 0, 0, DateTimeKind.Utc),
        [],
        [],
        [],
        0,
        fotosNoDisponibles,
        firma,
        null,
        new DateTime(2026, 11, 30, 19, 0, 0, DateTimeKind.Utc));

    [Fact]
    public void GeneraElPdfAunqueFalteLaImagenDeLaFirmaYLasFotos()
    {
        var firma = new FirmaPdf(null, "María López", new DateTime(2026, 11, 30, 17, 0, 0, DateTimeKind.Utc), 14.08, -87.04);

        var pdf = new QuestInformePdfGenerator().Generar(Modelo(firma, fotosNoDisponibles: 2));

        Assert.Equal("%PDF", Encoding.ASCII.GetString(pdf, 0, 4));

        var destino = Environment.GetEnvironmentVariable("AGROCITA_PDF_PRUEBA");
        if (!string.IsNullOrEmpty(destino))
        {
            File.WriteAllBytes(destino, pdf);
        }
    }

    [Fact]
    public void GeneraElPdfDeUnaVisitaSinFirmar()
    {
        var pdf = new QuestInformePdfGenerator().Generar(Modelo(null, fotosNoDisponibles: 0));

        Assert.Equal("%PDF", Encoding.ASCII.GetString(pdf, 0, 4));
    }
}
