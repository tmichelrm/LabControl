using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Controllers
{
    [ApiController]
    [Route("api/Equipos")]
    public class EquiposController : ControllerBase
    {
        private readonly LabDbContext db;

        public EquiposController(LabDbContext db)
        {
            this.db = db;
        }

        [HttpGet]
        public async Task<ActionResult<List<Equipos>>> GetEquipos()
        {
            return await db.Equipos.AsNoTracking().ToListAsync();
        }

        [HttpGet("EquiposConCategoria")]
        public async Task<ActionResult<List<Equipos>>> GetEquiposConCategoria()
        {
            return await db
                .Equipos.AsNoTracking()
                .Include(e => e.IdCategoriaNavigation)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Equipos>> GetEquipo(int id)
        {
            var equipo = await db.Equipos.AsNoTracking()
                .Include(e => e.IdCategoriaNavigation)
                .FirstOrDefaultAsync(e => e.Id == id);

            if (equipo is null)
                return NotFound();

            return equipo;
        }

        [HttpPost]
        public async Task<ActionResult<Equipos>> Crear(Equipos equipo)
        {
            if (equipo.Estado is not ("disponible" or "prestado" or "reparacion"))
                return BadRequest("El estado debe ser disponible, prestado o reparacion");

            if (!await db.Categorias.AnyAsync(c => c.Id == equipo.IdCategoria))
                return BadRequest("La categoria no existe");

            if (await db.Equipos.AnyAsync(e => e.NumeroSerie == equipo.NumeroSerie))
                return Conflict("Ya existe un equipo con ese numero de serie");

            await db.Equipos.AddAsync(equipo);
            await db.SaveChangesAsync();

            return CreatedAtAction(nameof(GetEquipo), new { id = equipo.Id }, equipo);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> Actualizar(int id, Equipos equipo)
        {
            if (id != equipo.Id)
                return BadRequest("El id no coincide");

            if (equipo.Estado is not ("disponible" or "prestado" or "reparacion"))
                return BadRequest("El estado debe ser disponible, prestado o reparacion");

            if (!await db.Equipos.AnyAsync(e => e.Id == id))
                return NotFound();

            if (!await db.Categorias.AnyAsync(c => c.Id == equipo.IdCategoria))
                return BadRequest("La categoria no existe");

            if (await db.Equipos.AnyAsync(e => e.NumeroSerie == equipo.NumeroSerie && e.Id != id))
                return Conflict("Ya existe otro equipo con ese numero de serie");

            db.Entry(equipo).State = EntityState.Modified;
            await db.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Eliminar(int id)
        {
            var equipo = await db.Equipos.FindAsync(id);
            if (equipo is null)
                return NotFound();

            if (await db.Prestamos.AnyAsync(p => p.IdEquipo == id))
                return Conflict("No se puede eliminar: el equipo tiene prestamos");

            if (await db.Incidencias.AnyAsync(i => i.IdEquipo == id))
                return Conflict("No se puede eliminar: el equipo tiene incidencias");

            db.Equipos.Remove(equipo);
            await db.SaveChangesAsync();

            return NoContent();
        }
    }
}
