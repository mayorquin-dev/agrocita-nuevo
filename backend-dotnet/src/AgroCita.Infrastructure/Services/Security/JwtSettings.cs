using System.Text;

namespace AgroCita.Infrastructure.Services.Security;

public class JwtSettings
{
    public const string SectionName = "JwtSettings";

    public const int LongitudMinimaClave = 32;

    public string SecretKey { get; set; } = string.Empty;

    public string Issuer { get; set; } = string.Empty;

    public string Audience { get; set; } = string.Empty;

    public int ExpirationMinutes { get; set; }

    public bool ClaveSuficiente =>
        Encoding.UTF8.GetByteCount(SecretKey) >= LongitudMinimaClave;
}
