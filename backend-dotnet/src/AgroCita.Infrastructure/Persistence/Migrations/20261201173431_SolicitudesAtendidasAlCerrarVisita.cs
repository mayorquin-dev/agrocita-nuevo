using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroCita.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SolicitudesAtendidasAlCerrarVisita : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Solicitudes cuya visita ya se cerró con firma antes de este cambio: quedan atendidas.
            migrationBuilder.Sql("""
                UPDATE "Solicitud" s
                SET "Estado" = 'Atendida'
                WHERE s."Estado" IN ('Pendiente', 'EnAtencion')
                  AND EXISTS (SELECT 1 FROM "Visita" v WHERE v."SolicitudId" = s."Id" AND v."Estado" = 'Completada');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {

        }
    }
}
