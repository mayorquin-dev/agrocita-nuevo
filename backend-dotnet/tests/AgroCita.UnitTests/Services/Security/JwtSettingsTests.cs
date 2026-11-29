using AgroCita.Infrastructure.Services.Security;

namespace AgroCita.UnitTests.Services.Security;

public class JwtSettingsTests
{
    [Theory]
    [InlineData("")]
    [InlineData("clave-de-20-caracter")]
    [InlineData("1234567890123456789012345678901")]
    public void RechazaClavesDeMenosDe32Caracteres(string clave)
    {
        Assert.False(new JwtSettings { SecretKey = clave }.ClaveSuficiente);
    }

    [Theory]
    [InlineData("12345678901234567890123456789012")]
    [InlineData("agrocita-clave-solo-para-desarrollo-local-no-usar-en-produccion-2026")]
    public void AceptaClavesDe32CaracteresOMas(string clave)
    {
        Assert.True(new JwtSettings { SecretKey = clave }.ClaveSuficiente);
    }
}
