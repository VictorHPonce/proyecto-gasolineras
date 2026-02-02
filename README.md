Documentacion del **Proyecto Gasolineras**, donde trabajamos los puntos claves de normalización, ingesta y gestión de precios de estaciones de servicio.


Incluye:

✅ Estructura clara y profesional
✅ Secciones habituales de documentación
✅ Espacios indicados para imágenes (como tu EDR)
✅ Ejemplos de código formateados
✅ Explicación del uso del SP, índices, flujo ETL, etc.
✅ Plantilla ampliable

Puedes copiarlo directamente o pedirme que lo adapte a un repositorio concreto (GitHub, GitLab, etc.).

---

# 📘 Proyecto: Normalización, Gestión y Almacenamiento Histórico de Precios de Combustible

> Sistema diseñado para ingerir datos de estaciones de servicio, normalizarlos, evitar duplicados, mantener un histórico de precios y permitir consultas eficientes mediante una estructura relacional optimizada.

---

## 📑 Tabla de contenido

* [Descripción del Proyecto](#descripción-del-proyecto)
* [Arquitectura del Sistema](#arquitectura-del-sistema)
* [Modelo Entidad-Relación (ERD)](#modelo-entidad-relación-erd)
* [Estructura de la Base de Datos](#estructura-de-la-base-de-datos)
* [Flujo de Ingesta y Normalización](#flujo-de-ingesta-y-normalización)
* [Stored Procedure Principal](#stored-procedure-principal)
* [Prevención de Duplicados](#prevención-de-duplicados)
* [Histórico de Precios](#histórico-de-precios)
* [Índices Implementados](#índices-implementados)
* [Ventajas del Sistema](#ventajas-del-sistema)
* [Ejemplo de Ejecución](#ejemplo-de-ejecución)
* [To-Do / Mejoras Futuras](#to-do--mejoras-futuras)
* [Licencia](#licencia)

---

## 🧩 Descripción del Proyecto

Este proyecto tiene como objetivo:

* Normalizar datos provenientes de fuentes externas (API del Ministerio, XML, CSV, etc.).
* Unificar provincias, municipios, localidades, operadoras y carburantes.
* Detectar y evitar duplicados en estaciones mediante reglas o hashing.
* Registrar precios históricos correctamente, sin duplicar valores.
* Permitir consultas eficientes para análisis de evolución de precios.
* Mantener integridad referencial mediante un modelo relacional sólido.

Todo se realiza a través de un **procedimiento almacenado central (`sp_insertar_registro_combustible`)** que automatiza la ingesta.

---

## 🏗 Arquitectura del Sistema

```
Fuente de Datos → Normalización → Upsert de Estación → Registro Histórico → Consultas
```

* **ETL**: Se reciben datos sin normalizar.
* **Normalización**: Provincias, municipios, localidades, carburantes y operadoras se insertan o reusan.
* **Upsert**: Las estaciones se actualizan sin duplicarse.
* **Histórico**: Cada precio se almacena solo una vez por fecha.
* **Consultas**: Optimización gracias a índices y claves únicas.

---

## 🖼 Modelo Entidad-Relación (ERD)

> 📌 **Coloca aquí tu imagen del diagrama ERD**

Ejemplo de cómo insertarlo en markdown:

```md
![ERD del Proyecto](database/docs/erd.png)
```

---

## 🗄 Estructura de la Base de Datos

El proyecto contiene las siguientes tablas principales:

* **provincia**
* **municipio**
* **localidad**
* **operadora**
* **tipo_estacion**
* **estacion**
* **carburante**
* **precio_historico**

Cada tabla está normalizada para evitar redundancia y mejorar rendimiento.

👉 *Puedes ver el código completo en* `/sql/01-estructura.sql`

---

## 🔄 Flujo de Ingesta y Normalización

1. Insertar o comprobar provincia
2. Insertar o comprobar municipio
3. Insertar o comprobar localidad
4. Insertar o actualizar operadora
5. Insertar o comprobar tipo de estación
6. Insertar carburante
7. Upsert de estación (sin duplicados)
8. Insertar precio histórico si no existe ya

Este flujo está 100% automatizado en el stored procedure.

---

## 🧠 Stored Procedure Principal

### `sp_insertar_registro_combustible`

Se encarga de:

✔ Normalizar todos los datos
✔ Insertar o actualizar estaciones
✔ Evitar duplicados de precios por fecha
✔ Mantener integridad referencial
✔ Servir como entrada única para el ETL

Ejemplo de ejecución:

```sql
CALL sp_insertar_registro_combustible(
    'Madrid',
    'Madrid',
    'Chamartín',
    'REPSOL',
    'REM-123',
    'Terrestre',
    '28010',
    'Calle Pradillo 12',
    'D',
    40.46892,
    -3.68964,
    '24H',
    'Autoservicio',
    'Gasolina 95',
    1.549,
    '2025-02-03 10:00:00',
    NULL,
    NULL
);
```

---

## 🧬 Prevención de Duplicados

El sistema emplea varias estrategias:

### 📌 1. Restricciones UNIQUE

Ejemplo clave:

```sql
UNIQUE(direccion, codigo_postal, latitud, longitud)
```

Esto evita la creación de estaciones idénticas.

### 📌 2. Hash opcional para identificación extendida

Puedes incluir hash(nombre + CP + lat + lon + dirección):

* Para reconciliación de fuentes
* Para detectar estaciones duplicadas aunque cambie un campo no crítico
* Para clustering geográfico

*(Puedes pedirme que te genere el hash y añada columna + trigger)*

---

## 📉 Histórico de Precios

Los precios no se sobrescriben.

Cada valor nuevo se guarda como registro histórico:

```sql
UNIQUE(id_estacion, id_carburante, fecha_actualizacion)
```

Esto permite:

* Ver evolución temporal
* Comparar precios por día
* Realizar análisis estadístico

---

## 🚀 Índices Implementados

El sistema incluye índices optimizados para:

* Búsqueda geográfica
* Consultas por proveedor
* Históricos por fecha
* Agrupación por carburante
* Recuperación por localidad / municipio

Ejemplo:

```sql
CREATE INDEX idx_precio_fecha ON precio_historico(fecha_actualizacion);
```

---

## 🎯 Ventajas del Sistema

* No genera duplicados
* Históricos limpios y verificables
* Todo centralizado en un único procedimiento
* Alta eficiencia en consultas
* Fácil de extender (nuevos carburantes, operadores, provincias)
* Ideal para dashboards, informes y APIs

---

## 🧪 Ejemplo de consulta útil

### Último precio por estación y carburante:

```sql
SELECT *
FROM precio_historico ph
WHERE fecha_actualizacion = (
    SELECT MAX(fecha_actualizacion)
    FROM precio_historico
    WHERE id_estacion = ph.id_estacion
);
```

---

## 🛠 To-Do / Mejoras Futuras

* [ ] Añadir columna hash única para reconciliación
* [ ] Añadir triggers de auditoría
* [ ] Crear API REST para exponer precios
* [ ] Construir panel con Grafana o Metabase
* [ ] Añadir tests unitarios en PG TAP

---

## 📄 Licencia

MIT — libre para usar, modificar y compartir.

---

```mermAID
flowchart TD
    A[Frontend CSV Uploader] -->|Envía lotes de registros| B[Backend V2 - ingestBatchV2]
    B -->|Valida datos con Zod| C[Parámetros SP v2]
    C --> D[Stored Procedure sp_upsert_estacion_y_precio_v2]
    
    subgraph "SP v2: Inserción / Actualización"
        D --> E[Normalización geográfica: provincia, municipio, localidad]
        D --> F[Normalización operadora y tipo estación]
        D --> G[Generación hash único de estación]
        D --> H[Inserción / actualización de estación]
        D --> I[Comprobación último precio histórico]
        I -->|Precio cambiado| J[Insertar nuevo precio histórico]
        I -->|Precio igual| K[Omitir inserción de precio]
    end

    J --> L[OUT params: price_inserted = true]
    K --> L[OUT params: price_skipped = true]

    H --> M[OUT params: inserted_station / updated_station / station_id]

    L --> N[Backend recibe resultados y genera logs / métricas]
    M --> N
    N --> O[Frontend recibe estado: enviado, actualizado, omitido]

```