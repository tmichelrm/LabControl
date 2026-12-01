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

        // Equipos que ya tienen coordenadas (para el mapa)
        [HttpGet("ConUbicacion")]
        public async Task<ActionResult> GetEquiposConUbicacion()
        {
            var datos = await db.Equipos.AsNoTracking()
                .Where(e => e.Latitud != null && e.Longitud != null)
                .Select(e => new
                {
                    e.Id,
                    e.NumeroSerie,
                    e.Nombre,
                    e.Estado,
                    e.IdCategoria,
                    e.Latitud,
                    e.Longitud
                })
                .ToListAsync();

            return Ok(datos);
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

        [HttpGet("{id}/ubicacion")]
        public async Task<ActionResult> GetUbicacion(int id)
        {
            var equipo = await db.Equipos.AsNoTracking()
                .Where(e => e.Id == id)
                .Select(e => new
                {
                    e.Id,
                    e.Nombre,
                    e.Latitud,
                    e.Longitud
                })
                .FirstOrDefaultAsync();

            if (equipo is null)
                return NotFound();

            return Ok(equipo);
        }

        // Guarda lat/lng que vienen del navegador (geolocalizacion / mapa)
        [HttpPut("{id}/ubicacion")]
        public async Task<ActionResult> ActualizarUbicacion(int id, [FromBody] UbicacionDto ubicacion)
        {
            if (ubicacion.Latitud is null || ubicacion.Longitud is null)
                return BadRequest("Latitud y longitud son obligatorias");

            if (ubicacion.Latitud < -90 || ubicacion.Latitud > 90)
                return BadRequest("Latitud fuera de rango");

            if (ubicacion.Longitud < -180 || ubicacion.Longitud > 180)
                return BadRequest("Longitud fuera de rango");

            var equipo = await db.Equipos.FindAsync(id);
            if (equipo is null)
                return NotFound();

            equipo.Latitud = ubicacion.Latitud;
            equipo.Longitud = ubicacion.Longitud;
            await db.SaveChangesAsync();

            return Ok(new
            {
                equipo.Id,
                equipo.Nombre,
                equipo.Latitud,
                equipo.Longitud
            });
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

    public class UbicacionDto
    {
        public decimal? Latitud { get; set; }
        public decimal? Longitud { get; set; }
    }
}
