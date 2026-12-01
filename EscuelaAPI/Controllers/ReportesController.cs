using EscuelaAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Controllers
{
    [ApiController]
    [Route("api/Reportes")]
    public class ReportesController : ControllerBase
    {
        private readonly LabDbContext db;

        public ReportesController(LabDbContext db)
        {
            this.db = db;
        }

        // Grafica 1: equipos por estado (disponible, prestado, reparacion)
        [HttpGet("EquiposPorEstado")]
        public async Task<ActionResult> EquiposPorEstado()
        {
            var datos = await db.Equipos.AsNoTracking()
                .GroupBy(e => e.Estado)
                .Select(g => new
                {
                    estado = g.Key,
                    cantidad = g.Count()
                })
                .ToListAsync();

            return Ok(datos);
        }

        // Grafica 2: prestamos por periodo (agrupados por anio-mes)
        [HttpGet("PrestamosPorPeriodo")]
        public async Task<ActionResult> PrestamosPorPeriodo(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta)
        {
            var consulta = db.Prestamos.AsNoTracking().AsQueryable();

            if (desde is not null)
                consulta = consulta.Where(p => p.FechaSalida >= desde);

            if (hasta is not null)
                consulta = consulta.Where(p => p.FechaSalida <= hasta);

            var datos = await consulta
                .GroupBy(p => new { p.FechaSalida.Year, p.FechaSalida.Month })
                .Select(g => new
                {
                    anio = g.Key.Year,
                    mes = g.Key.Month,
                    periodo = g.Key.Year.ToString() + "-" + g.Key.Month.ToString("00"),
                    cantidad = g.Count()
                })
                .OrderBy(x => x.anio)
                .ThenBy(x => x.mes)
                .ToListAsync();

            return Ok(datos);
        }

        // Grafica 3: fallas por categoria
        [HttpGet("FallasPorCategoria")]
        public async Task<ActionResult> FallasPorCategoria()
        {
            var datos = await db.Incidencias.AsNoTracking()
                .GroupBy(i => i.CategoriaFalla)
                .Select(g => new
                {
                    categoriaFalla = g.Key,
                    cantidad = g.Count(),
                    criticas = g.Count(i => i.EsCritica)
                })
                .OrderByDescending(x => x.cantidad)
                .ToListAsync();

            return Ok(datos);
        }
    }
}
