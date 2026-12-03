using System;
using System.Collections.Generic;

namespace EscuelaAPI.Models;

public partial class Prestamos
{
    public int Id { get; set; }

    public int IdEquipo { get; set; }

    public int IdUsuario { get; set; }

    public DateTime FechaSalida { get; set; }

    public DateTime? FechaDevolucion { get; set; }

    public virtual Equipos? IdEquipoNavigation { get; set; }

    public virtual Usuarios? IdUsuarioNavigation { get; set; }

    public DateTime FechaLimite { get; set; }
    public bool Perdido { get; set; }
    public decimal? Sancion { get; set; }
}
