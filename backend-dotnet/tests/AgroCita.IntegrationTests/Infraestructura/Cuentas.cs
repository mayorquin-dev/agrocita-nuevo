namespace AgroCita.IntegrationTests.Infraestructura;

public record Cuenta(string Email, string Password);

public static class Cuentas
{
    public static readonly Cuenta SuperAdmin = new("superadmin@agrocita.hn", "SuperAdmin123*");
    public static readonly Cuenta AdminAgroConsulta = new("admin@agroconsulta.hn", "Admin123*");
    public static readonly Cuenta AdminAgroServicios = new("admin@agroservicios.hn", "Admin123*");
    public static readonly Cuenta Tecnico = new("tecnico@agroconsulta.hn", "Tecnico123*");
    public static readonly Cuenta Productora = new("productor@agroconsulta.hn", "Productor123*");
    public static readonly Cuenta Productor2 = new("productor2@agroconsulta.hn", "Productor123*");
}
