using EscuelaAPI.Hubs;
using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Controllers
{
    [ApiController]
    [Route("api/Incidencias")]
    public class IncidenciasController : ControllerBase
    {
        private readonly LabDbContext db;
        private readonly IHubContext<LabHub> hub;

        public IncidenciasController(LabDbContext db, IHubContext<LabHub> hub)
        {
            this.db = db;
            this.hub = hub;
        }

        [HttpGet]
        public async Task<ActionResult<List<Incidencias>>> GetIncidencias()
        {
            return await db.Incidencias.AsNoTracking().ToListAsync();
        }

        [HttpGet("IncidenciasDetalle")]
        public async Task<ActionResult<List<Incidencias>>> GetIncidenciasDetalle()
        {
            return await db.Incidencias.AsNoTracking()
                .Include(i => i.IdEquipoNavigation)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Incidencias>> GetIncidencia(int id)
        {
            var incidencia = await db.Incidencias.AsNoTracking()
                .Include(i => i.IdEquipoNavigation)
                .FirstOrDefaultAsync(i => i.Id == id);

            if (incidencia is null)
                return NotFound();

            return incidencia;
        }

        [HttpPost]
        public async Task<ActionResult<Incidencias>> Crear(Incidencias incidencia)
        {
            var equipo = await db.Equipos.FindAsync(incidencia.IdEquipo);
            if (equipo is null)
                return BadRequest("El equipo no existe");

            if (string.IsNullOrWhiteSpace(incidencia.Descripcion))
                return BadRequest("La descripcion es obligatoria");

            if (string.IsNullOrWhiteSpace(incidencia.CategoriaFalla))
                return BadRequest("La categoria de falla es obligatoria");

            if (incidencia.EsCritica)
                equipo.Estado = "reparacion";

            await db.Incidencias.AddAsync(incidencia);
            await db.SaveChangesAsync();

            if (incidencia.EsCritica)
            {
                await hub.Clients.All.SendAsync("FallaCritica", new
                {
                    incidencia.Id,
                    incidencia.IdEquipo,
                    incidencia.Descripcion,
                    incidencia.CategoriaFalla,
                    incidencia.EsCritica,
                    incidencia.Fecha
                });
            }

            return CreatedAtAction(nameof(GetIncidencia), new { id = incidencia.Id }, incidencia);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> Actualizar(int id, Incidencias incidencia)
        {
            if (id != incidencia.Id)
                return BadRequest("El id no coincide");

            if (!await db.Incidencias.AnyAsync(i => i.Id == id))
                return NotFound();

            if (!await db.Equipos.AnyAsync(e => e.Id == incidencia.IdEquipo))
                return BadRequest("El equipo no existe");

            if (string.IsNullOrWhiteSpace(incidencia.Descripcion))
                return BadRequest("La descripcion es obligatoria");

            if (string.IsNullOrWhiteSpace(incidencia.CategoriaFalla))
                return BadRequest("La categoria de falla es obligatoria");

            if (incidencia.EsCritica)
            {
                var equipo = await db.Equipos.FindAsync(incidencia.IdEquipo);
                if (equipo is not null)
                    equipo.Estado = "reparacion";
            }

            db.Entry(incidencia).State = EntityState.Modified;
            await db.SaveChangesAsync();

            if (incidencia.EsCritica)
            {
                await hub.Clients.All.SendAsync("FallaCritica", new
                {
                    incidencia.Id,
                    incidencia.IdEquipo,
                    incidencia.Descripcion,
                    incidencia.CategoriaFalla,
                    incidencia.EsCritica,
                    incidencia.Fecha
                });
            }

            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Eliminar(int id)
        {
            var incidencia = await db.Incidencias.FindAsync(id);
            if (incidencia is null)
                return NotFound();

            db.Incidencias.Remove(incidencia);
            await db.SaveChangesAsync();

            return NoContent();
        }
    }
}
