using System;
using System.Collections.Generic;

namespace EscuelaAPI.Models;

public partial class Carrera
{
    public byte Id { get; set; }

    public string Clave { get; set; } = null!;

    public string NombreCarrera { get; set; } = null!;

    public virtual ICollection<Alumno> Alumnos { get; set; } = new List<Alumno>();
}
