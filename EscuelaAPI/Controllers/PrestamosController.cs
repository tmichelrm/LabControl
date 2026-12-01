using EscuelaAPI.Hubs;
using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Controllers
{
    [ApiController]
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

        [HttpGet]
        public async Task<ActionResult<List<Prestamos>>> GetPrestamos()
        {
            return await db.Prestamos.AsNoTracking().ToListAsync();
        }

        [HttpGet("PrestamosDetalle")]
        public async Task<ActionResult<List<Prestamos>>> GetPrestamosDetalle()
        {
            return await db.Prestamos.AsNoTracking()
                .Include(p => p.IdEquipoNavigation)
                .Include(p => p.IdUsuarioNavigation)
                .ToListAsync();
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

            return prestamo;
        }

        [HttpPost]
        public async Task<ActionResult<Prestamos>> Crear(Prestamos prestamo)
        {
            var equipo = await db.Equipos.FindAsync(prestamo.IdEquipo);
            if (equipo is null)
                return BadRequest("El equipo no existe");

            if (!await db.Usuarios.AnyAsync(u => u.Id == prestamo.IdUsuario))
                return BadRequest("El usuario no existe");

            if (equipo.Estado != "disponible")
                return Conflict("El equipo no esta disponible");

            if (await db.Prestamos.AnyAsync(p => p.IdEquipo == prestamo.IdEquipo && p.FechaDevolucion == null))
                return Conflict("El equipo ya tiene un prestamo activo");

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
