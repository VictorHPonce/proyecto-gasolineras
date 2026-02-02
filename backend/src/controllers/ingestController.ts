import { Request, Response } from "express";
import { pool } from "../db";
import { z } from "zod";
import { createHash } from "crypto";

const rowSchema = z.object({
  provincia: z.string().nullable().optional(),
  municipio: z.string().nullable().optional(),
  localidad: z.string().nullable().optional(),
  operadora: z.string().nullable().optional(),
  rem: z.string().nullable().optional(),
  tipo_estacion: z.string().nullable().optional(),
  codigo_postal: z.string().nullable().optional(),
  direccion: z.string().nullable().optional(),
  margen: z.string().nullable().optional(),
  latitud: z.number().nullable().optional(),
  longitud: z.number().nullable().optional(),
  horario: z.string().nullable().optional(),
  tipo_servicio: z.string().nullable().optional(),
  carburante: z.string(),
  precio: z.number(),
  fecha_actualizacion: z.string().nullable().optional(),
});

// Hash para identificar estación, asegurando strings válidos
const getEstacionHash = (
  direccion: string | null | undefined, 
  cp: string | null | undefined, 
  lat: number | null | undefined, 
  lon: number | null | undefined, 
  operadora: string | null | undefined
) => {
  return createHash('md5')
    .update(`${direccion || ''}${cp || ''}${lat || 0}${lon || 0}${operadora || ''}`)
    .digest('hex');
};

export const ingestBatch = async (req: Request, res: Response) => {
  const { rows } = req.body;
  if (!Array.isArray(rows)) return res.status(400).json({ status: "error", message: "rows array required" });

  try {
    for (const item of rows) {
      const parsed = rowSchema.parse(item);

      // Preparar parámetros para SP
      const params = [
        parsed.provincia,
        parsed.municipio,
        parsed.localidad,
        parsed.operadora,
        parsed.rem,
        parsed.tipo_estacion,
        parsed.codigo_postal,
        parsed.direccion,
        parsed.margen,
        parsed.latitud,
        parsed.longitud,
        parsed.horario,
        parsed.tipo_servicio,
        parsed.carburante,
        parsed.precio,
        parsed.fecha_actualizacion ? new Date(parsed.fecha_actualizacion) : new Date(),
      ];

      // Llamada al SP original
      await pool.query(
        `CALL sp_insertar_registro_combustible(
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16
        )`,
        params
      );

      // Detectar automáticamente tipo de estación
      const tipo_categoria = parsed.margen ? 'Terrestre' : 'Marítima';
      const stationHash = getEstacionHash(
        parsed.direccion,
        parsed.codigo_postal,
        parsed.latitud,
        parsed.longitud,
        parsed.operadora
      );

      // Actualizar la categoría en la tabla estación
      await pool.query(`
        UPDATE estacion
        SET id_categoria = (SELECT id_categoria FROM categoria_estacion WHERE nombre = $1)
        WHERE station_hash = $2
      `, [tipo_categoria, stationHash]);
    }

    res.json({ status: "ok", inserted: rows.length });
  } catch (err: any) {
    console.error("Batch error", err);
    if (err?.issues) {
      return res.status(400).json({ status: "error", issues: err.issues });
    }
    return res.status(500).json({ status: "error", message: err.message || String(err) });
  }
};




/////////////////////////////////////////

// import { Request, Response } from "express";
// import { pool } from "../db";
// import { z } from "zod";

// const rowSchema = z.object({
//   provincia: z.string().nullable().optional(),
//   municipio: z.string().nullable().optional(),
//   localidad: z.string().nullable().optional(),
//   operadora: z.string().nullable().optional(),
//   rem: z.string().nullable().optional(),
//   tipo_estacion: z.string().nullable().optional(),
//   codigo_postal: z.string().nullable().optional(),
//   direccion: z.string().nullable().optional(),
//   margen: z.string().nullable().optional(),
//   latitud: z.number().nullable().optional(),
//   longitud: z.number().nullable().optional(),
//   horario: z.string().nullable().optional(),
//   tipo_servicio: z.string().nullable().optional(),
//   carburante: z.string(),
//   precio: z.number(),
//   fecha_actualizacion: z.string().nullable().optional(),
// });

// export const ingestBatch = async (req: Request, res: Response) => {
//   const { rows } = req.body;
//   if (!Array.isArray(rows)) return res.status(400).json({ status: "error", message: "rows array required" });

//   try {
//     // Mejor ejecutar en una transacción por batch si quieres atomicidad parcial
//     for (const [i, item] of rows.entries()) {
//       // Validación: lanzará con detalles si algo maltyped
//       const parsed = rowSchema.parse(item);

//       // Mapeo a parámetros del SP. Asegúrate que el orden coincide con tu SP.
//       const params = [
//         parsed.provincia,
//         parsed.municipio,
//         parsed.localidad,
//         parsed.operadora,
//         parsed.rem,
//         parsed.tipo_estacion,
//         parsed.codigo_postal,
//         parsed.direccion,
//         parsed.margen,
//         parsed.latitud,
//         parsed.longitud,
//         parsed.horario,
//         parsed.tipo_servicio,
//         parsed.carburante,
//         parsed.precio,
//         parsed.fecha_actualizacion ? new Date(parsed.fecha_actualizacion) : new Date(),
//       ];

//       // Llamada al SP; ajusta llamada si tu SP tiene distinto número/orden de parámetros
//       await pool.query(
//         `CALL sp_insertar_registro_combustible(
//           $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16
//         )`,
//         params
//       );
//     }

//     res.json({ status: "ok", inserted: rows.length });
//   } catch (err: any) {
//     console.error("Batch error", err);
//     // si err es ZodError queremos sacar el detalle
//     if (err?.issues) {
//       return res.status(400).json({ status: "error", issues: err.issues });
//     }
//     return res.status(500).json({ status: "error", message: err.message || String(err) });
//   }
// };
