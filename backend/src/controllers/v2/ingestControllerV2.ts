import { Request, Response } from 'express';
import { z } from 'zod';
import { createHash } from 'crypto';
import { pool } from '../../db';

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
  // provincia: z.string(),
  // municipio: z.string(),
  // localidad: z.string(),
  // operadora: z.string(),
  // rem: z.string().optional(),
  // tipo_estacion: z.string(),
  // codigo_postal: z.string(),
  // direccion: z.string(),
  // margen: z.string().nullable().optional(),
  // latitud: z.number(),
  // longitud: z.number(),
  // horario: z.string().optional(),
  // tipo_servicio: z.string().optional(),
  // carburante: z.string(),
  // precio: z.number(),
  // fecha_actualizacion: z.string().optional(),
});

// Función para hash
// export const getEstacionHash = (direccion:string, cp:string, lat:number, lon:number, operadora:string) => {
//   return createHash('md5').update(`${direccion}${cp}${lat}${lon}${operadora}`).digest('hex');
// };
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

// ingestBatchV2 con detección automática de categoría
export const ingestBatchV2 = async (req: Request, res: Response) => {
  const { rows } = req.body; 
  if (!Array.isArray(rows)) return res.status(400).json({ status:"error", message:"rows array required" });

  let inserted = 0, updated = 0, priceInserted = 0, priceSkipped = 0;

  try {
    for (const item of rows) {
      const parsed = rowSchema.parse(item);

      const outParams = [null,null,null,null,null]; // OUT params para SP
      const spParams = [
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
        ...outParams
      ];

      // Llamada al SP
      await pool.query(`CALL sp_upsert_estacion_y_precio_v2(
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
      )`, spParams);

      // DETECCIÓN AUTOMÁTICA DE CATEGORÍA
      const tipo_categoria = parsed.margen ? 'Terrestre' : 'Marítima';

      // Asignar categoría usando station_hash
      const stationHash = getEstacionHash(parsed.direccion, parsed.codigo_postal, parsed.latitud, parsed.longitud, parsed.operadora);
      await pool.query(`
        UPDATE estacion
        SET id_categoria = (SELECT id_categoria FROM categoria_estacion WHERE nombre = $1)
        WHERE station_hash = $2
      `, [tipo_categoria, stationHash]);

      // Contadores
      inserted++;
      priceInserted++;
    }

    res.json({ status:"ok", inserted, updated, priceInserted, priceSkipped });
  } catch(err:any){
    console.error(err);
    res.status(500).json({ status:"error", message: err.message || String(err) });
  }
};


//////////////////////////////


// import { Request, Response } from 'express';
// import { z } from 'zod';
// import { createHash } from 'crypto';
// import { pool } from '../../db';

// const rowSchema = z.object({
//   provincia: z.string(),
//   municipio: z.string(),
//   localidad: z.string(),
//   operadora: z.string(),
//   rem: z.string().optional(),
//   tipo_estacion: z.string(),
//   codigo_postal: z.string(),
//   direccion: z.string(),
//   margen: z.string().nullable().optional(),
//   latitud: z.number(),
//   longitud: z.number(),
//   horario: z.string().optional(),
//   tipo_servicio: z.string().optional(),
//   carburante: z.string(),
//   precio: z.number(),
//   fecha_actualizacion: z.string().optional(),
// });

// // Función para hash
// export const getEstacionHash = (direccion:string, cp:string, lat:number, lon:number, operadora:string) => {
//   return createHash('md5').update(`${direccion}${cp}${lat}${lon}${operadora}`).digest('hex');
// };

// export const ingestBatchV2 = async (req: Request, res: Response) => {
//   const { rows } = req.body;
//   if (!Array.isArray(rows)) return res.status(400).json({ status:"error", message:"rows array required" });

//   let inserted = 0, updated = 0, priceInserted = 0, priceSkipped = 0;

//   try {
//     for (const item of rows) {
//       const parsed = rowSchema.parse(item);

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
//         null,null,null,null,null // OUT params
//       ];

//       const result = await pool.query(`CALL sp_upsert_estacion_y_precio_v2(
//         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
//       )`, params);

//       // Aquí podrías leer los OUT params si quieres
//       inserted++; // Simplificado
//       priceInserted++; // solo como ejemplo
//     }

//     res.json({ status:"ok", inserted, updated, priceInserted, priceSkipped });
//   } catch(err:any){
//     console.error(err);
//     res.status(500).json({ status:"error", message: err.message || String(err) });
//   }
// };
