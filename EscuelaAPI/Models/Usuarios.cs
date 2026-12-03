using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace EscuelaAPI.Models;


public partial class Usuarios
{
    public int Id { get; set; }

    public string NoControl { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string Correo { get; set; } = null!;

    public string Rol { get; set; } = null!;

    public virtual ICollection<Prestamos> Prestamos { get; set; } = new List<Prestamos>();
    [JsonIgnore]
    public string? PasswordHash { get; set; }
}
