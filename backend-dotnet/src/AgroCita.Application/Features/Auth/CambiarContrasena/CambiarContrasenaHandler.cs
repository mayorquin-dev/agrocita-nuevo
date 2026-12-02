using AgroCita.Application.Common.Exceptions;
using AgroCita.Application.Common.Interfaces;
using AgroCita.Application.Common.Models;
using AgroCita.Domain.Entities;
using FluentValidation;

namespace AgroCita.Application.Features.Auth.CambiarContrasena;

public record CambiarContrasenaDto(string PasswordActual, string PasswordNueva);

public class CambiarContrasenaValidator : AbstractValidator<CambiarContrasenaDto>
{
    public CambiarContrasenaValidator()
    {
        RuleFor(x => x.PasswordActual)
            .NotEmpty().WithMessage("Escriba su contraseña actual.");

        RuleFor(x => x.PasswordNueva)
            .NotEmpty().WithMessage("La contraseña nueva es obligatoria.")
            .MinimumLength(8).WithMessage("La contraseña debe tener al menos 8 caracteres.")
            .Matches("[A-Z]").WithMessage("La contraseña debe incluir una mayúscula.")
            .Matches(@"\d").WithMessage("La contraseña debe incluir un número.")
            .NotEqual(x => x.PasswordActual).WithMessage("La contraseña nueva debe ser distinta de la actual.");
    }
}

/// <summary>Cualquier usuario cambia su propia contraseña confirmando la actual.</summary>
public class CambiarContrasenaHandler(
    ICurrentUserService usuarioActual,
    IRepository<User> usuarios,
    IPasswordHashService hash,
    IUnitOfWork unitOfWork,
    IValidator<CambiarContrasenaDto> validator)
{
    public async Task HandleAsync(CambiarContrasenaDto dto, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(dto, ct);

        var usuarioId = usuarioActual.UsuarioId;
        var usuario = await usuarios.FirstAsync(u => u.Id == usuarioId && u.Activo, sinFiltroEmpresa: true, ct: ct)
            ?? throw new NotFoundException("El usuario no existe.");

        if (!hash.VerifyPassword(usuario.PasswordHash, dto.PasswordActual))
        {
            throw Errores.Campo(nameof(dto.PasswordActual), "La contraseña actual no es correcta.");
        }

        usuario.PasswordHash = hash.HashPassword(dto.PasswordNueva);
        await unitOfWork.SaveChangesAsync(ct);
    }
}
