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
    [Route("api/Carreras")]
    public class CarrerasController : ControllerBase
    {
       private readonly  EscuelaBdContext _db;
       public CarrerasController(EscuelaBdContext db)
        {
            _db = db;
        }
        [HttpGet]
        public async Task<ActionResult<List<Carrera>>> GetCarreras()
        {
            return await _db.Carreras.ToListAsync();
        }
    }
}