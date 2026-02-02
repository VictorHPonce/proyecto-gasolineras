-- Crear esquema
CREATE SCHEMA IF NOT EXISTS public;

-- Provincias
CREATE TABLE IF NOT EXISTS provincia (
    id_provincia SERIAL PRIMARY KEY,
    nombre VARCHAR(255) UNIQUE NOT NULL
);

-- Municipios
CREATE TABLE IF NOT EXISTS municipio (
    id_municipio SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    id_provincia INT NOT NULL REFERENCES provincia(id_provincia),
    UNIQUE(nombre, id_provincia)  -- índice único para búsqueda rápida por provincia
);

-- Localidades
CREATE TABLE IF NOT EXISTS localidad (
    id_localidad SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    id_municipio INT NOT NULL REFERENCES municipio(id_municipio),
    UNIQUE(nombre, id_municipio)  -- índice único por municipio
);

-- Operadora / Empresa
CREATE TABLE IF NOT EXISTS operadora (
    id_operadora SERIAL PRIMARY KEY,
    nombre VARCHAR(500) UNIQUE NOT NULL,
    rem VARCHAR(500)
);

-- Tipos de estación
CREATE TABLE IF NOT EXISTS tipo_estacion (
    id_tipo_estacion SERIAL PRIMARY KEY,
    nombre VARCHAR(500) UNIQUE NOT NULL
);

-- Estaciones
CREATE TABLE IF NOT EXISTS estacion (
    id_estacion SERIAL PRIMARY KEY,
    codigo_postal VARCHAR(10),
    direccion TEXT,
    margen VARCHAR(5),
    latitud DECIMAL(10,6),
    longitud DECIMAL(10,6),
    horario TEXT,
    tipo_servicio VARCHAR(500),
    id_localidad INT NOT NULL REFERENCES localidad(id_localidad),
    id_operadora INT NOT NULL REFERENCES operadora(id_operadora),
    id_tipo_estacion INT NOT NULL REFERENCES tipo_estacion(id_tipo_estacion),
    UNIQUE(direccion, codigo_postal, latitud, longitud) -- evita duplicados exactos
);

-- Carburantes
CREATE TABLE IF NOT EXISTS carburante (
    id_carburante SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    unidad_medida VARCHAR(10) DEFAULT '€/L'
);

-- Precios históricos
CREATE TABLE IF NOT EXISTS precio_historico (
    id_precio SERIAL PRIMARY KEY,
    id_estacion INT NOT NULL REFERENCES estacion(id_estacion),
    id_carburante INT NOT NULL REFERENCES carburante(id_carburante),
    fecha_actualizacion TIMESTAMP NOT NULL,
    precio DECIMAL(10,3) NOT NULL,
    CONSTRAINT unq_precio UNIQUE (id_estacion, id_carburante, fecha_actualizacion)
);

--- Se agreaga tabla y relaciones para poder filtrar por estaciones de servicios Terrestres y Maritimas
-- Tabla de categorías
CREATE TABLE IF NOT EXISTS categoria_estacion (
    id_categoria SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL
);

-- Insertar valores iniciales
INSERT INTO categoria_estacion(nombre) VALUES ('Terrestre'), ('Marítima')
ON CONFLICT (nombre) DO NOTHING;

-- Añadir columna a estación
ALTER TABLE estacion
ADD COLUMN IF NOT EXISTS id_categoria INT REFERENCES categoria_estacion(id_categoria);


-- Índices automáticos creados por PRIMARY KEY y UNIQUE:
-- 1. provincia.id_provincia -> búsqueda rápida por ID
-- 2. provincia.nombre UNIQUE -> evita duplicados, búsqueda rápida por nombre
-- 3. municipio.id_municipio
-- 4. municipio (nombre, id_provincia) UNIQUE -> búsqueda rápida de municipio en su provincia
-- 5. localidad.id_localidad
-- 6. localidad (nombre, id_municipio) UNIQUE -> búsqueda rápida de localidad en su municipio
-- 7. operadora.id_operadora y operadora.nombre UNIQUE
-- 8. tipo_estacion.id_tipo_estacion y nombre UNIQUE
-- 9. estacion.id_estacion y UNIQUE(direccion, codigo_postal, latitud, longitud) -> evita duplicados exactos
-- 10. carburante.id_carburante y nombre UNIQUE
-- 11. precio_historico.id_precio y UNIQUE(id_estacion, id_carburante, fecha_actualizacion) -> evita duplicados de registro histórico

-- Índices adicionales recomendados:
CREATE INDEX idx_estacion_localidad ON estacion(id_localidad);
-- Razón: Consultas frecuentes por provincia/municipio/localidad necesitan este índice.

CREATE INDEX idx_precio_estacion_carburante_fecha ON precio_historico(id_estacion, id_carburante, fecha_actualizacion);
-- Razón: Consultas por estación, tipo de carburante y rango de fechas son comunes en reportes históricos.

CREATE INDEX idx_estacion_operadora ON estacion(id_operadora);
-- Razón: Consultas por operadora (rótulo) más rápidas.

CREATE INDEX idx_estacion_tipo ON estacion(id_tipo_estacion);
-- Razón: Filtrar estaciones por tipo (Terrestre/Marítima).

CREATE INDEX idx_precio_fecha ON precio_historico(fecha_actualizacion);
-- Razón: Consultas de precios por fecha, análisis de evolución.


-- V2 identificador unico 
ALTER TABLE estacion
ADD COLUMN IF NOT EXISTS station_hash VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS idx_estacion_hash
ON estacion(station_hash);

