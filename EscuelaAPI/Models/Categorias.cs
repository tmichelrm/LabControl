using System;
using System.Collections.Generic;

namespace EscuelaAPI.Models;

public partial class Categorias
{
    public byte Id { get; set; }

    public string Nombre { get; set; } = null!;

    public virtual ICollection<Equipos> Equipos { get; set; } = new List<Equipos>();
}
