using AgroCita.Application.Common.Interfaces;
using AgroCita.Application.Common.Services;
using AgroCita.Domain.Entities;
using Microsoft.AspNetCore.Mvc.Filters;

namespace AgroCita.API.Filters;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public class SinValidarSuscripcionAttribute : Attribute;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public class RequiereFuncionAttribute(FuncionPlan funcion) : Attribute
{
    public FuncionPlan Funcion { get; } = funcion;
}

public class SuscripcionActivaFilter(
    ICurrentUserService usuarioActual,
    SuscripcionService suscripcion) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(
        ActionExecutingContext context,
        ActionExecutionDelegate next)
    {
        var omitir = context.ActionDescriptor.EndpointMetadata
            .OfType<SinValidarSuscripcionAttribute>()
            .Any();

        if (!omitir && usuarioActual.EmpresaId is not null)
        {
            await suscripcion.ExigirActivaAsync(context.HttpContext.RequestAborted);
        }

        if (usuarioActual.EmpresaId is not null)
        {
            var requeridas = context.ActionDescriptor.EndpointMetadata
                .OfType<RequiereFuncionAttribute>()
                .Select(a => a.Funcion)
                .Distinct();

            foreach (var funcion in requeridas)
            {
                await suscripcion.ExigirFuncionAsync(funcion, context.HttpContext.RequestAborted);
            }
        }

        await next();
    }
}
