-- SP para insertar un nuevo rigistro
CREATE OR REPLACE PROCEDURE sp_insertar_registro_combustible(
    -- Geografía
    p_provincia VARCHAR,
    p_municipio VARCHAR,
    p_localidad VARCHAR,

    -- Operadora
    p_operadora_nombre VARCHAR,
    p_rem VARCHAR,

    -- Estación
    p_tipo_estacion_nombre VARCHAR,
    p_codigo_postal VARCHAR,
    p_direccion TEXT,
    p_margen VARCHAR,
    p_latitud DECIMAL,
    p_longitud DECIMAL,
    p_horario TEXT,
    p_tipo_servicio VARCHAR,

    -- Precios
    p_carburante_nombre VARCHAR,
    p_precio DECIMAL,
    p_fecha_actualizacion TIMESTAMP
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_provincia INT;
    v_id_municipio INT;
    v_id_localidad INT;
    v_id_operadora INT;
    v_id_tipo_estacion INT;
    v_id_estacion INT;
    v_id_carburante INT;
BEGIN
    -- 1️ Geografía
    INSERT INTO provincia(nombre)
    VALUES (p_provincia)
    ON CONFLICT (nombre) DO NOTHING
    RETURNING id_provincia INTO v_id_provincia;
    IF v_id_provincia IS NULL THEN
        SELECT id_provincia INTO v_id_provincia FROM provincia WHERE nombre = p_provincia;
    END IF;

    INSERT INTO municipio(nombre, id_provincia)
    VALUES (p_municipio, v_id_provincia)
    ON CONFLICT (nombre, id_provincia) DO NOTHING
    RETURNING id_municipio INTO v_id_municipio;
    IF v_id_municipio IS NULL THEN
        SELECT id_municipio INTO v_id_municipio
        FROM municipio 
        WHERE nombre = p_municipio AND id_provincia = v_id_provincia;
    END IF;

    INSERT INTO localidad(nombre, id_municipio)
    VALUES (p_localidad, v_id_municipio)
    ON CONFLICT (nombre, id_municipio) DO NOTHING
    RETURNING id_localidad INTO v_id_localidad;
    IF v_id_localidad IS NULL THEN
        SELECT id_localidad INTO v_id_localidad
        FROM localidad 
        WHERE nombre = p_localidad AND id_municipio = v_id_municipio;
    END IF;

    -- 2️ Operadora
    INSERT INTO operadora(nombre, rem)
    VALUES (p_operadora_nombre, p_rem)
    ON CONFLICT (nombre) DO UPDATE SET rem = EXCLUDED.rem
    RETURNING id_operadora INTO v_id_operadora;

    -- 3️ Tipo estación
    INSERT INTO tipo_estacion(nombre)
    VALUES (p_tipo_estacion_nombre)
    ON CONFLICT (nombre) DO NOTHING
    RETURNING id_tipo_estacion INTO v_id_tipo_estacion;
    IF v_id_tipo_estacion IS NULL THEN
        SELECT id_tipo_estacion INTO v_id_tipo_estacion
        FROM tipo_estacion WHERE nombre = p_tipo_estacion_nombre;
    END IF;

    -- 4️ Carburante
    INSERT INTO carburante(nombre)
    VALUES (p_carburante_nombre)
    ON CONFLICT (nombre) DO NOTHING
    RETURNING id_carburante INTO v_id_carburante;
    IF v_id_carburante IS NULL THEN
        SELECT id_carburante INTO v_id_carburante
        FROM carburante WHERE nombre = p_carburante_nombre;
    END IF;

    -- 5️ Estación
    INSERT INTO estacion(
        id_localidad, id_operadora, id_tipo_estacion,
        codigo_postal, direccion, margen, latitud, longitud, horario, tipo_servicio
    )
    VALUES (
        v_id_localidad, v_id_operadora, v_id_tipo_estacion,
        p_codigo_postal, p_direccion, p_margen, p_latitud, p_longitud, p_horario, p_tipo_servicio
    )
    ON CONFLICT (direccion, codigo_postal, latitud, longitud)
    DO UPDATE 
    SET 
        id_localidad = EXCLUDED.id_localidad,
        id_operadora = EXCLUDED.id_operadora,
        id_tipo_estacion = EXCLUDED.id_tipo_estacion,
        horario = EXCLUDED.horario
    RETURNING id_estacion INTO v_id_estacion;

    -- 6️ Precio histórico de carburante
    INSERT INTO precio_historico(
        id_estacion, id_carburante, fecha_actualizacion, precio
    )
    VALUES(
        v_id_estacion, v_id_carburante, p_fecha_actualizacion, p_precio
    )
    ON CONFLICT (id_estacion, id_carburante, fecha_actualizacion) DO NOTHING;
END;
$$;

-- SP V2 para insertar o actualizar estación y precio solo si cambia
CREATE OR REPLACE PROCEDURE sp_upsert_estacion_y_precio_v2(
    -- Geografía
    p_provincia VARCHAR,
    p_municipio VARCHAR,
    p_localidad VARCHAR,
    -- Operadora
    p_operadora_nombre VARCHAR,
    p_rem VARCHAR,
    -- Estación
    p_tipo_estacion_nombre VARCHAR,
    p_codigo_postal VARCHAR,
    p_direccion TEXT,
    p_margen VARCHAR,
    p_latitud DECIMAL,
    p_longitud DECIMAL,
    p_horario TEXT,
    p_tipo_servicio VARCHAR,
    -- Precios
    p_carburante_nombre VARCHAR,
    p_precio DECIMAL,
    p_fecha_actualizacion TIMESTAMP,
    -- OUTs
    OUT o_inserted_station BOOLEAN,
    OUT o_updated_station BOOLEAN,
    OUT o_price_inserted BOOLEAN,
    OUT o_price_skipped BOOLEAN,
    OUT o_station_id INT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_provincia INT;
    v_id_municipio INT;
    v_id_localidad INT;
    v_id_operadora INT;
    v_id_tipo_estacion INT;
    v_id_estacion INT;
    v_id_carburante INT;
    v_last_price DECIMAL;
    v_hash TEXT;
    v_exists_estacion BOOLEAN;
BEGIN
    -- Generar hash único
    v_hash := md5(p_direccion || p_codigo_postal || p_latitud || p_longitud || p_operadora_nombre);

    -- 1️⃣ Normalización geográfica
    INSERT INTO provincia(nombre)
    VALUES (p_provincia)
    ON CONFLICT (nombre) DO NOTHING
    RETURNING id_provincia INTO v_id_provincia;
    IF v_id_provincia IS NULL THEN
        SELECT id_provincia INTO v_id_provincia FROM provincia WHERE nombre = p_provincia;
    END IF;

    INSERT INTO municipio(nombre, id_provincia)
    VALUES (p_municipio, v_id_provincia)
    ON CONFLICT (nombre, id_provincia) DO NOTHING
    RETURNING id_municipio INTO v_id_municipio;
    IF v_id_municipio IS NULL THEN
        SELECT id_municipio INTO v_id_municipio FROM municipio WHERE nombre = p_municipio AND id_provincia = v_id_provincia;
    END IF;

    INSERT INTO localidad(nombre, id_municipio)
    VALUES (p_localidad, v_id_municipio)
    ON CONFLICT (nombre, id_municipio) DO NOTHING
    RETURNING id_localidad INTO v_id_localidad;
    IF v_id_localidad IS NULL THEN
        SELECT id_localidad INTO v_id_localidad FROM localidad WHERE nombre = p_localidad AND id_municipio = v_id_municipio;
    END IF;

    -- 2️⃣ Normalización operadora
    INSERT INTO operadora(nombre, rem)
    VALUES (p_operadora_nombre, p_rem)
    ON CONFLICT (nombre) DO UPDATE SET rem = EXCLUDED.rem
    RETURNING id_operadora INTO v_id_operadora;

    -- 3️⃣ Normalización tipo de estación
    INSERT INTO tipo_estacion(nombre)
    VALUES (p_tipo_estacion_nombre)
    ON CONFLICT (nombre) DO NOTHING
    RETURNING id_tipo_estacion INTO v_id_tipo_estacion;
    IF v_id_tipo_estacion IS NULL THEN
        SELECT id_tipo_estacion INTO v_id_tipo_estacion FROM tipo_estacion WHERE nombre = p_tipo_estacion_nombre;
    END IF;

    -- 4️⃣ Normalización carburante
    SELECT id_carburante INTO v_id_carburante FROM carburante WHERE nombre = p_carburante_nombre;
    IF v_id_carburante IS NULL THEN
        INSERT INTO carburante(nombre) VALUES (p_carburante_nombre)
        ON CONFLICT (nombre) DO NOTHING
        RETURNING id_carburante INTO v_id_carburante;
        IF v_id_carburante IS NULL THEN
            SELECT id_carburante INTO v_id_carburante FROM carburante WHERE nombre = p_carburante_nombre;
        END IF;
    END IF;

    -- 5️⃣ Inserción/upsert de estación
    SELECT EXISTS(
        SELECT 1 FROM estacion
        WHERE direccion = p_direccion
          AND codigo_postal = p_codigo_postal
          AND latitud = p_latitud
          AND longitud = p_longitud
    ) INTO v_exists_estacion;

    IF NOT v_exists_estacion THEN
        -- Insert
        INSERT INTO estacion(
            id_localidad, id_operadora, id_tipo_estacion,
            codigo_postal, direccion, margen, latitud, longitud, horario, tipo_servicio, station_hash
        ) VALUES (
            v_id_localidad, v_id_operadora, v_id_tipo_estacion,
            p_codigo_postal, p_direccion, p_margen, p_latitud, p_longitud, p_horario, p_tipo_servicio, v_hash
        )
        RETURNING id_estacion INTO v_id_estacion;
        o_inserted_station := TRUE;
        o_updated_station := FALSE;
    ELSE
        -- Update
        UPDATE estacion
        SET id_localidad = v_id_localidad,
            id_operadora = v_id_operadora,
            id_tipo_estacion = v_id_tipo_estacion,
            horario = p_horario
        WHERE direccion = p_direccion
          AND codigo_postal = p_codigo_postal
          AND latitud = p_latitud
          AND longitud = p_longitud
        RETURNING id_estacion INTO v_id_estacion;
        o_inserted_station := FALSE;
        o_updated_station := TRUE;
    END IF;

    o_station_id := v_id_estacion;

    -- 6️⃣ Insertar precio solo si cambia
    SELECT precio INTO v_last_price
    FROM precio_historico
    WHERE id_estacion = v_id_estacion AND id_carburante = v_id_carburante
    ORDER BY fecha_actualizacion DESC
    LIMIT 1;

    IF v_last_price IS NULL OR v_last_price <> p_precio THEN
        INSERT INTO precio_historico(
            id_estacion, id_carburante, fecha_actualizacion, precio
        ) VALUES(v_id_estacion, v_id_carburante, p_fecha_actualizacion, p_precio);
        o_price_inserted := TRUE;
        o_price_skipped := FALSE;
    ELSE
        o_price_inserted := FALSE;
        o_price_skipped := TRUE;
    END IF;

END;
$$;


-- Función de consulta inteligente
CREATE OR REPLACE FUNCTION fn_consulta_inteligente(
    p_tipo_estacion text DEFAULT NULL,
    p_tipo_combustible text DEFAULT NULL,
    p_provincia text DEFAULT NULL,
    p_comunidad text DEFAULT NULL,
    p_distancia_max_km numeric DEFAULT NULL,
    p_orden text DEFAULT NULL,
    p_limite integer DEFAULT 1
)
RETURNS TABLE (
    provincia text,
    municipio text,
    localidad text,
    operadora_nombre text,
    rem text,
    tipo_estacion text,
    codigo_postal text,
    direccion text,
    margen text,
    latitud numeric,
    longitud numeric,
    horario text,
    tipo_servicio text,
    carburante text,
    precio numeric,
    fecha_actualizacion timestamp
) AS $$
BEGIN
    RETURN QUERY
    SELECT *
    FROM vw_estaciones
    WHERE (p_tipo_estacion IS NULL OR tipo_estacion = p_tipo_estacion)
      AND (p_tipo_combustible IS NULL OR combustible = p_tipo_combustible)
      AND (p_provincia IS NULL OR provincia = p_provincia)
      AND (p_comunidad IS NULL OR comunidad = p_comunidad)
      AND (p_distancia_max_km IS NULL OR distancia_km <= p_distancia_max_km)
    ORDER BY CASE 
                WHEN p_orden = 'min' THEN precio
                WHEN p_orden = 'max' THEN -precio
                ELSE precio
             END
    LIMIT p_limite;
END;
$$ LANGUAGE plpgsql;


--vista 
DROP VIEW IF EXISTS vw_estaciones;

CREATE VIEW vw_estaciones AS
SELECT
    p.nombre AS provincia,
    m.nombre AS municipio,
    l.nombre AS localidad,
    o.nombre AS operadora_nombre,
    o.rem,
    te.nombre AS tipo_estacion,
    e.codigo_postal,
    e.direccion,
    e.margen,
    e.latitud,
    e.longitud,
    e.horario,
    e.tipo_servicio,
    c.nombre AS carburante,       -- Aquí pones el alias que quieras
    ph.precio,
    ph.fecha_actualizacion,
    NULL::text AS comunidad,
    NULL::numeric AS distancia_km
FROM estacion e
JOIN localidad l ON l.id_localidad = e.id_localidad
JOIN municipio m ON m.id_municipio = l.id_municipio
JOIN provincia p ON p.id_provincia = m.id_provincia
JOIN operadora o ON o.id_operadora = e.id_operadora
JOIN tipo_estacion te ON te.id_tipo_estacion = e.id_tipo_estacion
JOIN precio_historico ph ON ph.id_estacion = e.id_estacion
JOIN carburante c ON c.id_carburante = ph.id_carburante;
