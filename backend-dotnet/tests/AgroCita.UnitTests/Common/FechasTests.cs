using AgroCita.Application.Common.Models;

namespace AgroCita.UnitTests.Common;

public class FechasTests
{
    [Theory]
    [InlineData("2026-12-01T05:30:00Z", "2026-11-30")] // 11:30 p. m. del 30 en Honduras
    [InlineData("2026-12-01T06:00:00Z", "2026-12-01")] // medianoche en Honduras
    [InlineData("2026-12-01T17:00:00Z", "2026-12-01")]
    public void ElDiaSeCuentaEnLaHoraDeHonduras(string utc, string dia)
    {
        var instante = DateTime.Parse(utc, null, System.Globalization.DateTimeStyles.AdjustToUniversal);

        Assert.Equal(DateOnly.Parse(dia), Fechas.DiaEnHonduras(instante));
    }
}
