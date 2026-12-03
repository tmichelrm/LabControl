using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using EscuelaAPI.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace EscuelaAPI.Controllers
{
    public record LoginDto(string Correo, string Password);
    public record RegistroDto(string NoControl, string Nombre, string Correo, string Password);

    [ApiController]
    [Route("api/Auth")]
    public class AuthController : ControllerBase
    {
        private readonly LabDbContext db;
        private readonly IConfiguration config;
        private readonly PasswordHasher<Usuarios> hasher = new();

        public AuthController(LabDbContext db, IConfiguration config)
        {
            this.db = db;
            this.config = config;
        }

        [HttpPost("login")]
        public async Task<ActionResult> Login(LoginDto dto)
        {
            var u = await db.Usuarios.FirstOrDefaultAsync(x => x.Correo == dto.Correo);

            if (u is null || u.PasswordHash is null ||
                hasher.VerifyHashedPassword(u, u.PasswordHash, dto.Password) == PasswordVerificationResult.Failed)
                return Unauthorized("Correo o contraseña incorrectos");

            return Ok(Respuesta(u));
        }

        // Crea una cuenta nueva (solicitante) o activa una cuenta que ya existía sin contraseña
        [HttpPost("registro")]
        public async Task<ActionResult> Registro(RegistroDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 6)
                return BadRequest("La contraseña debe tener al menos 6 caracteres");

            var u = await db.Usuarios.FirstOrDefaultAsync(x => x.Correo == dto.Correo);

            if (u is not null)
            {
                if (u.PasswordHash is not null)
                    return Conflict("Ese correo ya tiene una cuenta");
                if (u.NoControl != dto.NoControl)
                    return BadRequest("El número de control no coincide con ese correo");
            }
            else
            {
                if (await db.Usuarios.AnyAsync(x => x.NoControl == dto.NoControl))
                    return Conflict("Ya existe un usuario con ese número de control");

                u = new Usuarios
                {
                    NoControl = dto.NoControl,
                    Nombre = dto.Nombre,
                    Correo = dto.Correo,
                    Rol = "solicitante"   // nadie se auto-registra como responsable
                };
                db.Usuarios.Add(u);
            }

            u.PasswordHash = hasher.HashPassword(u, dto.Password);
            await db.SaveChangesAsync();

            return Ok(Respuesta(u));
        }

        private object Respuesta(Usuarios u) => new
        {
            token = CrearToken(u),
            usuario = new { u.Id, u.NoControl, u.Nombre, u.Correo, u.Rol }
        };

        private string CrearToken(Usuarios u)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));
            var token = new JwtSecurityToken(
                issuer: config["Jwt:Issuer"],
                audience: config["Jwt:Audience"],
                claims: new[]
                {
                    new Claim(ClaimTypes.NameIdentifier, u.Id.ToString()),
                    new Claim(ClaimTypes.Role, u.Rol)
                },
                expires: DateTime.UtcNow.AddHours(8),
                signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}