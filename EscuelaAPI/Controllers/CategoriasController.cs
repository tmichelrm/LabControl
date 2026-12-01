using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Controllers
{
    [ApiController]
    [Route("api/Categorias")]
    public class CategoriasController : ControllerBase
    {
        private readonly LabDbContext db;

        public CategoriasController(LabDbContext db)
        {
            this.db=db;
        }

        [HttpGet]
        public async Task<ActionResult<List<Categorias>>> GetCategorias()
        {
            return await db.Categorias.AsNoTracking().ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Categorias>> GetCategoria(byte id)
        {
            var categoria = await db.Categorias.AsNoTracking()
                .FirstOrDefaultAsync(c => c.Id == id);

            if (categoria is null)
                return NotFound();

            return categoria;
        }

        [HttpPost]
        public async Task<ActionResult<Categorias>> Crear(Categorias categoria)
        {
            if (await db.Categorias.AnyAsync(c => c.Nombre == categoria.Nombre))
                return Conflict("Ya existe una categoria con ese nombre");

            await db.Categorias.AddAsync(categoria);
            await db.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCategoria), new { id = categoria.Id }, categoria);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> Actualizar(byte id, Categorias categoria)
        {
            if (id != categoria.Id)
                return BadRequest("El id no coincide");

            if (!await db.Categorias.AnyAsync(c => c.Id == id))
                return NotFound();

            if (await db.Categorias.AnyAsync(c => c.Nombre == categoria.Nombre && c.Id != id))
                return Conflict("Ya existe otra categoria con ese nombre");

            db.Entry(categoria).State = EntityState.Modified;
            await db.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Eliminar(byte id)
        {
            var categoria = await db.Categorias.FindAsync(id);
            if (categoria is null)
                return NotFound();

            if (await db.Equipos.AnyAsync(e => e.IdCategoria == id))
                return Conflict("No se puede eliminar: hay equipos en esta categoria");

            db.Categorias.Remove(categoria);
            await db.SaveChangesAsync();

            return NoContent();
        }
    }
}
