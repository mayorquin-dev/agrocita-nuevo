using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroCita.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class FuncionesPorPlan : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Funciones",
                table: "Plan",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Funciones de cada plan (ver FuncionesPorPlan): Básico 0, Profesional 31, Empresarial 127.
            migrationBuilder.Sql("""UPDATE "Plan" SET "Funciones" = 31 WHERE "Nombre" = 'Profesional';""");
            migrationBuilder.Sql("""UPDATE "Plan" SET "Funciones" = 127 WHERE "Nombre" = 'Empresarial';""");

            // La empresa de demostración AgroConsulta tiene inventario: pasa al plan Empresarial.
            migrationBuilder.Sql("""
                UPDATE "Suscripcion" s
                SET "PlanId" = p."Id"
                FROM "Plan" p, "Empresa" e
                WHERE p."Nombre" = 'Empresarial'
                  AND e."Id" = s."EmpresaId"
                  AND e."RTN" = '08019999123456'
                  AND s."Id" = (SELECT MAX(x."Id") FROM "Suscripcion" x WHERE x."EmpresaId" = e."Id");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Funciones",
                table: "Plan");
        }
    }
}
