using EscuelaAPI.Hubs;
using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

namespace EscuelaAPI.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/Prestamos")]
    public class PrestamosController : ControllerBase
    {
        private readonly LabDbContext db;
        private readonly IHubContext<LabHub> hub;

        public PrestamosController(LabDbContext db, IHubContext<LabHub> hub)
        {
            this.db = db;
            this.hub = hub;
        }
        public const int DiasPrestamo = 3;
        private int UsuarioId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        private bool EsResponsable => User.IsInRole("responsable");

        [HttpGet]
        public async Task<ActionResult<List<Prestamos>>> GetPrestamos()
        {
            var q = db.Prestamos.AsNoTracking();
            if (!EsResponsable) q = q.Where(p => p.IdUsuario == UsuarioId);
            return await q.ToListAsync();
            }


        [HttpGet("PrestamosDetalle")]
        public async Task<ActionResult<List<Prestamos>>> GetPrestamosDetalle()
        {
            var q = db.Prestamos.AsNoTracking()
            .Include(p => p.IdEquipoNavigation)
            .Include(p => p.IdUsuarioNavigation)
            .AsQueryable();
            if (!EsResponsable) q = q.Where(p => p.IdUsuario == UsuarioId);
            return await q.ToListAsync();
            }

        [HttpGet("{id}")]
        public async Task<ActionResult<Prestamos>> GetPrestamo(int id)
        {
            var prestamo = await db.Prestamos.AsNoTracking()
                .Include(p => p.IdEquipoNavigation)
                .Include(p => p.IdUsuarioNavigation)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (prestamo is null)
                return NotFound();
            if (!EsResponsable && prestamo.IdUsuario != UsuarioId)
            return Forbid();
            return prestamo;
        }

        [HttpPost]
        public async Task<ActionResult<Prestamos>> Crear(Prestamos prestamo)
        {
            if (!EsResponsable) prestamo.IdUsuario = UsuarioId;   // el solicitante no puede pedir a nombre de otro
            var equipo = await db.Equipos.FindAsync(prestamo.IdEquipo);
            if (equipo is null)
                return BadRequest("El equipo no existe");

            if (!await db.Usuarios.AnyAsync(u => u.Id == prestamo.IdUsuario))
                return BadRequest("El usuario no existe");

            if (equipo.Estado != "disponible")
                return Conflict("El equipo no esta disponible");

            if (await db.Prestamos.AnyAsync(p => p.IdEquipo == prestamo.IdEquipo && p.FechaDevolucion == null))
                return Conflict("El equipo ya tiene un prestamo activo");

            prestamo.FechaLimite = prestamo.FechaSalida.AddDays(DiasPrestamo);
            prestamo.Perdido = false;
            prestamo.Sancion = null;
            prestamo.FechaDevolucion = null;
            equipo.Estado = "prestado";

            await db.Prestamos.AddAsync(prestamo);
            await db.SaveChangesAsync();

            await hub.Clients.All.SendAsync("PrestamoSolicitado", new
            {
                prestamo.Id,
                prestamo.IdEquipo,
                prestamo.IdUsuario,
                prestamo.FechaSalida,
                prestamo.FechaDevolucion
            });

            return CreatedAtAction(nameof(GetPrestamo), new { id = prestamo.Id }, prestamo);
        }

        [Authorize(Roles = "responsable")]
        [HttpPut("{id}")]
        public async Task<ActionResult> Actualizar(int id, Prestamos prestamo)
        {
            if (id != prestamo.Id)
                return BadRequest("El id no coincide");

            var actual = await db.Prestamos.FindAsync(id);
            if (actual is null)
                return NotFound();

            if (!await db.Equipos.AnyAsync(e => e.Id == prestamo.IdEquipo))
                return BadRequest("El equipo no existe");

            if (!await db.Usuarios.AnyAsync(u => u.Id == prestamo.IdUsuario))
                return BadRequest("El usuario no existe");

            var huboDevolucion = actual.FechaDevolucion is null && prestamo.FechaDevolucion is not null;

            if (huboDevolucion)
            {
                var equipo = await db.Equipos.FindAsync(prestamo.IdEquipo);
                if (equipo is not null)
                    equipo.Estado = "disponible";
            }

            actual.IdEquipo = prestamo.IdEquipo;
            actual.IdUsuario = prestamo.IdUsuario;
            actual.FechaSalida = prestamo.FechaSalida;
            actual.FechaDevolucion = prestamo.FechaDevolucion;

            await db.SaveChangesAsync();

            if (huboDevolucion)
            {
                await hub.Clients.All.SendAsync("EquipoDevuelto", new
                {
                    actual.Id,
                    actual.IdEquipo,
                    actual.IdUsuario,
                    actual.FechaSalida,
                    actual.FechaDevolucion
                });
            }

            return NoContent();
        }

        [Authorize(Roles = "responsable")]
        [HttpPost("{id}/perdido")]
        public async Task<ActionResult> MarcarPerdido(int id)
        {
            var p = await db.Prestamos
            .Include(x => x.IdEquipoNavigation)
            .FirstOrDefaultAsync(x => x.Id == id);
            if (p is null) return NotFound();
            if (p.FechaDevolucion is not null) return Conflict("El equipo ya fue devuelto");
            if (p.Perdido) return Conflict("El préstamo ya está marcado como perdido");
            
            var equipo = p.IdEquipoNavigation!;
            if (equipo.Costo <= 0)
            return BadRequest("Registre el costo del equipo antes de aplicar la sanción");
            p.Perdido = true;
            p.Sancion = equipo.Costo;     // la sanción es el costo registrado
            equipo.Estado = "perdido";
            await db.SaveChangesAsync();
            
            await hub.Clients.All.SendAsync("EquipoPerdido", new { p.Id, p.IdEquipo, p.IdUsuario, p.Sancion });
            return Ok(new { p.Id, p.Sancion });
            }

        [Authorize(Roles = "responsable")]
        [HttpDelete("{id}")]
        public async Task<ActionResult> Eliminar(int id)
        {
            var prestamo = await db.Prestamos.FindAsync(id);
            if (prestamo is null)
                return NotFound();

            if (prestamo.FechaDevolucion is null)
            {
                var equipo = await db.Equipos.FindAsync(prestamo.IdEquipo);
                if (equipo is not null)
                    equipo.Estado = "disponible";
            }

            db.Prestamos.Remove(prestamo);
            await db.SaveChangesAsync();

            return NoContent();
        }
    }
}
