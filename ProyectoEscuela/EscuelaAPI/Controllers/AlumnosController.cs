using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Controllers
{
    [ApiController]
    [Route("api/Alumnos")]
    public class AlumnosController : ControllerBase
    {
        private readonly EscuelaBdContext db;

        public AlumnosController(EscuelaBdContext db)
        {
            this.db = db;
        }

        [HttpGet]
        public async Task<ActionResult<List<Alumno>>> GetAlumnos()
        {
            return await db.Alumnos.ToListAsync();
        }

        [HttpGet("AlumnosConCarrera")]
        public async Task<ActionResult<List<Alumno>>> GetAlumnosConCarrera()
        {
            return await db.Alumnos.AsNoTracking().Include(x => x.IdCarreraNavigation).ToListAsync();
        }

        [HttpGet("AlumnosPorNC")]
        public async Task<ActionResult<Alumno>> GetAlumnosPorNC(string nc)
        {
            var alumno = db.Alumnos.AsNoTracking().Include(c => c.IdCarreraNavigation).FirstOrDefault(a => a.NoControl == nc);
            if(alumno is null)
                return NotFound();
            return alumno;
        }

        [HttpPost]
        public async Task<ActionResult<Alumno>> Crear(Alumno alumno)
        {
            if(!await db.Carreras.AnyAsync(c => c.Id == alumno.IdCarrera))
                return BadRequest ("La carrera no existe");
            if(await db.Alumnos.AnyAsync(a => a.NoControl == alumno.NoControl))
                return Conflict("Ya existe un alumno con ese numero de control");

            await db.Alumnos.AddAsync(alumno);
            await db.SaveChangesAsync();
            //return Ok();
            return CreatedAtAction("AlumnoPorNC", new{nc= alumno.NoControl, alumno});
        }
        [HttpPut]
        public async Task<ActionResult<Alumno>> Actualizar(string nc, Alumno alumno)
        {
            if(nc!= alumno.NoControl)
                return BadRequest ("La informacion no coincide");
            if(!await db.Alumnos.AnyAsync(a => a.NoControl== nc))
                return NotFound();
            if(!await db.Carreras.AnyAsync(c => c.Id == alumno.IdCarrera))
                return BadRequest("La carrera no coincide");
            if(await db.Alumnos.AnyAsync(a => a.NoControl == alumno.NoControl && a.NoControl != nc))
                return Conflict("La informacion sobre el  numero de control no coincide");
            
            db.Entry(alumno).State=EntityState.Modified;
            await db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete]
        public async Task<ActionResult> Eliminar(string nc)
        {
            var alumno = await db.Alumnos.FindAsync(nc);
            if(alumno is null)
                return NotFound();

            db.Alumnos.Remove(alumno);
            await db.SaveChangesAsync();
            return NoContent();
        }
    }
}