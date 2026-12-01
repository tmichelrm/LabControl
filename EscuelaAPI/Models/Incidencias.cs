using System;
using System.Collections.Generic;

namespace EscuelaAPI.Models;

public partial class Incidencias
{
    public int Id { get; set; }

    public int IdEquipo { get; set; }

    public string Descripcion { get; set; } = null!;

    public string CategoriaFalla { get; set; } = null!;

    public bool EsCritica { get; set; }

    public DateTime Fecha { get; set; }

    public virtual Equipos? IdEquipoNavigation { get; set; }
}
