-- Borramos los indices creados
DROP INDEX IF EXISTS idx_estacion_localidad;
DROP INDEX IF EXISTS idx_estacion_operadora;
DROP INDEX IF EXISTS idx_precio_fecha;
DROP INDEX IF EXISTS idx_estacion_tipo;
DROP INDEX IF EXISTS idx_estacion_cp;
DROP INDEX IF EXISTS idx_estacion_hash;
DROP INDEX IF EXISTS idx_municipio_provincia;
DROP INDEX IF EXISTS idx_localidad_municipio;
DROP INDEX IF EXISTS idx_precio_carburante;
DROP INDEX IF EXISTS idx_precio_carburante_valor;


SELECT tablename, indexname, indexdef 
FROM pg_indexes 
WHERE schemaname = 'public' 
ORDER BY tablename;


EXPLAIN ANALYZE
SELECT e.id_estacion, e.direccion, e.tipo_servicio 
FROM estacion e 
WHERE e.id_localidad = 1;

-- Para filtrar por localidad 
CREATE INDEX IF NOT EXISTS idx_estacion_localidad ON estacion(id_localidad);



EXPLAIN ANALYZE
SELECT id_estacion, direccion, margen 
FROM estacion 
WHERE id_operadora = 5;

-- Para filtrar por operadora (ej. ver solo Repsol)
CREATE INDEX IF NOT EXISTS idx_estacion_operadora ON estacion(id_operadora);


EXPLAIN ANALYZE
SELECT count(*) 
FROM precio_historico 
WHERE fecha_actualizacion BETWEEN '2023-01-01' AND '2025-12-01'; 

-- Para filtrar por fecha de actualización en precios históricos
CREATE INDEX IF NOT EXISTS idx_precio_fecha ON precio_historico(fecha_actualizacion);

EXPLAIN ANALYZE
SELECT id_estacion, direccion, horario 
FROM estacion 
WHERE codigo_postal = '28038';

-- Para filtrar por código postal
CREATE INDEX IF NOT EXISTS idx_estacion_cp ON estacion(codigo_postal);


EXPLAIN ANALYZE
SELECT id_estacion, direccion, tipo_servicio
FROM estacion 
WHERE id_tipo_estacion = 1;


-- Para filtrar por tipo (Terrestre vs Marítima)
CREATE INDEX IF NOT EXISTS idx_estacion_tipo ON estacion(id_tipo_estacion);

EXPLAIN ANALYZE
SELECT id_estacion, direccion, latitud, longitud
FROM estacion 
WHERE station_hash IS NOT NULL;

-- Para filtrar por hash de estación
CREATE INDEX IF NOT EXISTS idx_estacion_hash ON estacion(station_hash);


CREATE INDEX IF NOT EXISTS idx_municipio_provincia ON municipio(id_provincia);
CREATE INDEX IF NOT EXISTS idx_localidad_municipio ON localidad(id_municipio); 
CREATE INDEX IF NOT EXISTS idx_precio_carburante ON precio_historico(id_carburante);


EXPLAIN ANALYZE
SELECT 
    pr.nombre as provincia,
    m.nombre as municipio,
    avg(ph.precio) as precio_medio
FROM precio_historico ph
JOIN carburante c ON ph.id_carburante = c.id_carburante
JOIN estacion e ON ph.id_estacion = e.id_estacion     
JOIN localidad l ON e.id_localidad = l.id_localidad  
JOIN municipio m ON l.id_municipio = m.id_municipio  
JOIN provincia pr ON m.id_provincia = pr.id_provincia 
WHERE c.nombre LIKE '%Gasolina 95%'
  AND pr.nombre = 'Madrid'
GROUP BY pr.nombre, m.nombre;


EXPLAIN ANALYZE
SELECT 
    o.nombre AS operadora, 
    e.direccion, 
    p.precio, 
    p.fecha_actualizacion
FROM precio_historico p
JOIN estacion e ON p.id_estacion = e.id_estacion
JOIN operadora o ON e.id_operadora = o.id_operadora
JOIN carburante c ON p.id_carburante = c.id_carburante
WHERE c.nombre LIKE '%Gasolina 95%'
ORDER BY p.precio DESC         
LIMIT 50;

CREATE INDEX IF NOT EXISTS idx_precio_carburante_valor ON precio_historico(id_carburante, precio DESC);


EXPLAIN ANALYZE
SELECT 
    e.id_estacion, 
    e.direccion, 
    o.nombre AS operadora,
    p.precio
FROM estacion e
JOIN operadora o ON e.id_operadora = o.id_operadora
JOIN precio_historico p ON e.id_estacion = p.id_estacion
WHERE o.nombre ILIKE 'REPSOL%';


ALTER TABLE operadora DROP CONSTRAINT IF EXISTS operadora_nombre_key;
DROP INDEX IF EXISTS idx_estacion_operadora;

CREATE INDEX IF NOT EXISTS idx_estacion_operadora ON estacion(id_operadora);
CREATE UNIQUE INDEX operadora_nombre_key ON operadora(nombre);