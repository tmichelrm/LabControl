CREATE DATABASE LabDB;
GO

USE LabDB;
GO

CREATE TABLE Categorias
(
	Id TINYINT IDENTITY NOT NULL PRIMARY KEY,
	Nombre VARCHAR(80) NOT NULL UNIQUE,
	Edificio VARCHAR(120) NULL,
	Latitud DECIMAL(9,6) NULL,
	Longitud DECIMAL(9,6) NULL
);
GO

CREATE TABLE Usuarios
(
	Id INT IDENTITY NOT NULL PRIMARY KEY,
	NoControl VARCHAR(10) NOT NULL UNIQUE,
	Nombre VARCHAR(100) NOT NULL,
	Correo VARCHAR(150) NOT NULL UNIQUE,
	Rol VARCHAR(30) NOT NULL CHECK (Rol IN ('responsable', 'solicitante'))
);
GO

CREATE TABLE Equipos
(
	Id INT IDENTITY NOT NULL PRIMARY KEY,
	NumeroSerie VARCHAR(40) NOT NULL UNIQUE,
	Nombre VARCHAR(120) NOT NULL,
	Estado VARCHAR(20) NOT NULL CHECK (Estado IN ('disponible', 'prestado', 'reparacion')),
	IdCategoria TINYINT NOT NULL,
	Latitud DECIMAL(9,6) NULL,
	Longitud DECIMAL(9,6) NULL,
	CONSTRAINT FK_Equipos_Categorias FOREIGN KEY (IdCategoria) REFERENCES Categorias(Id)
);
GO

CREATE TABLE Prestamos
(
	Id INT IDENTITY NOT NULL PRIMARY KEY,
	IdEquipo INT NOT NULL,
	IdUsuario INT NOT NULL,
	FechaSalida DATETIME2 NOT NULL,
	FechaDevolucion DATETIME2 NULL,
	CONSTRAINT FK_Prestamos_Equipos FOREIGN KEY (IdEquipo) REFERENCES Equipos(Id),
	CONSTRAINT FK_Prestamos_Usuarios FOREIGN KEY (IdUsuario) REFERENCES Usuarios(Id)
);
GO

CREATE TABLE Incidencias
(
	Id INT IDENTITY NOT NULL PRIMARY KEY,
	IdEquipo INT NOT NULL,
	Descripcion VARCHAR(300) NOT NULL,
	CategoriaFalla VARCHAR(50) NOT NULL,
	EsCritica BIT NOT NULL,
	Fecha DATETIME2 NOT NULL,
	CONSTRAINT FK_Incidencias_Equipos FOREIGN KEY (IdEquipo) REFERENCES Equipos(Id)
);
GO

INSERT INTO Categorias (Nombre) VALUES
('Laptop'),
('Proyector'),
('Cable');
GO

INSERT INTO Usuarios (NoControl, Nombre, Correo, Rol) VALUES
('23TE0255', 'Luis Felipe', 'L23TE0255@teziutlan.tecnm.mx', 'responsable'),
('23TE0256', 'Carlos Hernandez', 'L23TE0256@teziutlan.tecnm.mx', 'solicitante');
GO

INSERT INTO Equipos (NumeroSerie, Nombre, Estado, IdCategoria, Latitud, Longitud) VALUES
('LAP-001', 'Laptop Dell Laboratorio 1', 'disponible', 1, 19.883692, -97.393381),
('PRO-001', 'Proyector Epson Aula 3', 'prestado', 2, NULL, NULL),
('CAB-001', 'Cable HDMI 5m', 'reparacion', 3, 19.884100, -97.392900);
GO

INSERT INTO Prestamos (IdEquipo, IdUsuario, FechaSalida, FechaDevolucion) VALUES
(2, 2, '2026-11-20T09:00:00', NULL),
(1, 2, '2026-11-10T08:30:00', '2026-11-12T14:00:00');
GO

INSERT INTO Incidencias (IdEquipo, Descripcion, CategoriaFalla, EsCritica, Fecha) VALUES
(3, 'El cable no transmite video', 'Conexion', 1, '2026-11-25T11:15:00'),
(1, 'La batería dura menos de una hora', 'Energia', 0, '2026-11-18T16:40:00');
GO
