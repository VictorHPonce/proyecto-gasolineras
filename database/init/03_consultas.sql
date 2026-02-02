
-- Empresa con más estaciones terrestres.
SELECT o.nombre AS empresa, COUNT(*) AS total_terrestres
FROM estacion e
JOIN operadora o ON e.id_operadora = o.id_operadora
JOIN categoria_estacion c ON e.id_categoria = c.id_categoria
WHERE c.nombre = 'Terrestre'
GROUP BY o.nombre
ORDER BY total_terrestres DESC
LIMIT 1;

-- Empresa con más estaciones marítimas.
SELECT o.nombre AS empresa, COUNT(*) AS total_maritimas
FROM estacion e
JOIN operadora o ON e.id_operadora = o.id_operadora
JOIN categoria_estacion c ON e.id_categoria = c.id_categoria
WHERE c.nombre = 'Marítima'
GROUP BY o.nombre
ORDER BY total_maritimas DESC
LIMIT 1;


-- Estación más barata para Gasolina 95 E5 en la Comunidad de Madrid.
SELECT e.id_estacion,
       op.nombre AS empresa,
       p.precio,
       c.nombre AS carburante,
       e.direccion,
       e.codigo_postal,
       e.margen,
       e.latitud,
       e.longitud
FROM estacion e
JOIN localidad l ON l.id_localidad = e.id_localidad
JOIN municipio m ON m.id_municipio = l.id_municipio
JOIN provincia pr ON pr.id_provincia = m.id_provincia
JOIN operadora op ON op.id_operadora = e.id_operadora
JOIN precio_historico p ON p.id_estacion = e.id_estacion
JOIN carburante c ON c.id_carburante = p.id_carburante
WHERE pr.nombre ILIKE 'Madrid'
  AND c.nombre ILIKE 'Gasolina 95 E5'
  AND p.fecha_actualizacion = (
        SELECT MAX(p2.fecha_actualizacion)
        FROM precio_historico p2
        WHERE p2.id_estacion = e.id_estacion
          AND p2.id_carburante = c.id_carburante
      )
ORDER BY p.precio ASC
LIMIT 1;


-- Estación más barata para Gasóleo A a menos de 10 km del centro de Albacete.
SELECT e.id_estacion, e.latitud, e.longitud
FROM estacion e
WHERE e.latitud IS NOT NULL
  AND e.longitud IS NOT NULL
LIMIT 20;

SELECT *
FROM (
    SELECT 
        e.id_estacion,
        op.nombre AS empresa,
        p.precio,
        c.nombre AS carburante,
        (
            6371 * ACOS(
                COS(RADIANS(38.994349))
                * COS(RADIANS(e.latitud))
                * COS(RADIANS(e.longitud) - RADIANS(-1.858542))
                + SIN(RADIANS(38.994349))
                * SIN(RADIANS(e.latitud))
            )
        ) AS distancia_km
    FROM estacion e
    JOIN operadora op ON op.id_operadora = e.id_operadora
    JOIN precio_historico p ON p.id_estacion = e.id_estacion
    JOIN carburante c ON c.id_carburante = p.id_carburante
    WHERE LOWER(c.nombre) = 'gasoleo a'
) AS sub
WHERE distancia_km <= 10
ORDER BY precio ASC
LIMIT 1;

-- Provincia con la estación marítima más cara de Gasolina 95 E5.
SELECT pr.nombre AS provincia, e.id_estacion, o.nombre AS empresa, p.precio
FROM estacion e
JOIN operadora o ON e.id_operadora = o.id_operadora
JOIN localidad l ON e.id_localidad = l.id_localidad
JOIN municipio m ON l.id_municipio = m.id_municipio
JOIN provincia pr ON m.id_provincia = pr.id_provincia
JOIN categoria_estacion cat ON e.id_categoria = cat.id_categoria
JOIN precio_historico p ON e.id_estacion = p.id_estacion
JOIN carburante c ON p.id_carburante = c.id_carburante
WHERE LOWER(c.nombre) = 'gasolina 95 e5'
  AND cat.nombre = 'Marítima'
ORDER BY p.precio DESC
LIMIT 1;






