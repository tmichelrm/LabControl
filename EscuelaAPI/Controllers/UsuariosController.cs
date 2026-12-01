using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Controllers
{
    [ApiController]
    [Route("api/Usuarios")]
    public class UsuariosController : ControllerBase
    {
        private readonly LabDbContext db;

        public UsuariosController(LabDbContext db)
        {
            this.db=db;
        }

        [HttpGet]
        public async Task<ActionResult<List<Usuarios>>> GetUsuarios()
        {
            return await db.Usuarios.AsNoTracking().ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Usuarios>> GetUsuario(int id)
        {
            var usuario = await db.Usuarios.AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == id);

            if (usuario is null)
                return NotFound();

            return usuario;
        }

        [HttpPost]
        public async Task<ActionResult<Usuarios>> Crear(Usuarios usuario)
        {
            if (usuario.Rol is not ("responsable" or "solicitante"))
                return BadRequest("El rol debe ser responsable o solicitante");

            if (await db.Usuarios.AnyAsync(u => u.NoControl == usuario.NoControl))
                return Conflict("Ya existe un usuario con ese numero de control");

            if (await db.Usuarios.AnyAsync(u => u.Correo == usuario.Correo))
                return Conflict("Ya existe un usuario con ese correo");

            await db.Usuarios.AddAsync(usuario);
            await db.SaveChangesAsync();

            return CreatedAtAction(nameof(GetUsuario), new { id = usuario.Id }, usuario);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> Actualizar(int id, Usuarios usuario)
        {
            if (id != usuario.Id)
                return BadRequest("El id no coincide");

            if (usuario.Rol is not ("responsable" or "solicitante"))
                return BadRequest("El rol debe ser responsable o solicitante");

            if (!await db.Usuarios.AnyAsync(u => u.Id == id))
                return NotFound();

            if (await db.Usuarios.AnyAsync(u => u.NoControl == usuario.NoControl && u.Id != id))
                return Conflict("Ya existe otro usuario con ese numero de control");

            if (await db.Usuarios.AnyAsync(u => u.Correo == usuario.Correo && u.Id != id))
                return Conflict("Ya existe otro usuario con ese correo");

            db.Entry(usuario).State = EntityState.Modified;
            await db.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Eliminar(int id)
        {
            var usuario = await db.Usuarios.FindAsync(id);
            if (usuario is null)
                return NotFound();

            if (await db.Prestamos.AnyAsync(p => p.IdUsuario == id))
                return Conflict("No se puede eliminar: el usuario tiene prestamos");

            db.Usuarios.Remove(usuario);
            await db.SaveChangesAsync();

            return NoContent();
        }
    }
}
