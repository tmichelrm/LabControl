using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace EscuelaAPI.Models;

public partial class LabDbContext : DbContext
{
    public LabDbContext()
    {
    }

    public LabDbContext(DbContextOptions<LabDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Categorias> Categorias { get; set; }

    public virtual DbSet<Equipos> Equipos { get; set; }

    public virtual DbSet<Incidencias> Incidencias { get; set; }

    public virtual DbSet<Prestamos> Prestamos { get; set; }

    public virtual DbSet<Usuarios> Usuarios { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        => optionsBuilder.UseSqlServer("name=SqlServerConnection");

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Categorias>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Categori__3214EC076B9A66DC");

            entity.HasIndex(e => e.Nombre, "UQ__Categori__75E3EFCF6206E0D9").IsUnique();

            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.Nombre)
                .HasMaxLength(80)
                .IsUnicode(false);
            entity.Property(e => e.Edificio)
                .HasMaxLength(120)
                .IsUnicode(false);
            entity.Property(e => e.Latitud).HasColumnType("decimal(9, 6)");
            entity.Property(e => e.Longitud).HasColumnType("decimal(9, 6)");
        });

        modelBuilder.Entity<Equipos>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Equipos__3214EC07B207AC23");

            entity.HasIndex(e => e.NumeroSerie, "UQ__Equipos__C545517716A80EDB").IsUnique();

            entity.Property(e => e.Estado)
                .HasMaxLength(20)
                .IsUnicode(false);
            entity.Property(e => e.Latitud).HasColumnType("decimal(9, 6)");
            entity.Property(e => e.Longitud).HasColumnType("decimal(9, 6)");
            entity.Property(e => e.Nombre)
                .HasMaxLength(120)
                .IsUnicode(false);
            entity.Property(e => e.NumeroSerie)
                .HasMaxLength(40)
                .IsUnicode(false);

            // NUEVO: costo de reposición (sanción por pérdida)
            entity.Property(e => e.Costo).HasColumnType("decimal(10, 2)");

            entity.HasOne(d => d.IdCategoriaNavigation).WithMany(p => p.Equipos)
                .HasForeignKey(d => d.IdCategoria)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Equipos_Categorias");
        });

        modelBuilder.Entity<Incidencias>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Incidenc__3214EC072873370E");

            entity.Property(e => e.CategoriaFalla)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Descripcion)
                .HasMaxLength(300)
                .IsUnicode(false);

            entity.HasOne(d => d.IdEquipoNavigation).WithMany(p => p.Incidencias)
                .HasForeignKey(d => d.IdEquipo)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Incidencias_Equipos");
        });

        modelBuilder.Entity<Prestamos>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Prestamo__3214EC07479F9885");

            // NUEVO: monto cobrado si el equipo se pierde
            entity.Property(e => e.Sancion).HasColumnType("decimal(10, 2)");

            entity.HasOne(d => d.IdEquipoNavigation).WithMany(p => p.Prestamos)
                .HasForeignKey(d => d.IdEquipo)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Prestamos_Equipos");

            entity.HasOne(d => d.IdUsuarioNavigation).WithMany(p => p.Prestamos)
                .HasForeignKey(d => d.IdUsuario)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Prestamos_Usuarios");
        });

        modelBuilder.Entity<Usuarios>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK__Usuarios__3214EC07745924E4");

            entity.HasIndex(e => e.Correo, "UQ__Usuarios__60695A19EB873751").IsUnique();

            entity.HasIndex(e => e.NoControl, "UQ__Usuarios__640039B7FD906118").IsUnique();

            entity.Property(e => e.Correo)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.NoControl)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.Nombre)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.Rol)
                .HasMaxLength(30)
                .IsUnicode(false);

            // NUEVO: hash de la contraseña
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(200)
                .IsUnicode(false);
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}