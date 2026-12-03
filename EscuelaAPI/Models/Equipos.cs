using System;
using System.Collections.Generic;

namespace EscuelaAPI.Models;

public partial class Equipos
{
    public int Id { get; set; }

    public string NumeroSerie { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string Estado { get; set; } = null!;

    public byte IdCategoria { get; set; }

    public decimal? Latitud { get; set; }

    public decimal? Longitud { get; set; }

    public virtual Categorias? IdCategoriaNavigation { get; set; }

    public virtual ICollection<Incidencias> Incidencias { get; set; } = new List<Incidencias>();

    public virtual ICollection<Prestamos> Prestamos { get; set; } = new List<Prestamos>();

    public decimal Costo { get; set; }
}
