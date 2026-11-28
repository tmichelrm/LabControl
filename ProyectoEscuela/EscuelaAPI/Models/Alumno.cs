using System;
using System.Collections.Generic;

namespace EscuelaAPI.Models;

public partial class Alumno
{
    public string NoControl { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string Apellidos { get; set; } = null!;

    public string? Correo { get; set; }

    public byte Semestre { get; set; }

    public byte IdCarrera { get; set; }

    public virtual Carrera? IdCarreraNavigation { get; set; } = null!;
}
