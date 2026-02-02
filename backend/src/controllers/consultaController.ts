import { Request, Response } from "express";
import { pool } from "../db";
import { consultasConfig } from "../config/consultasConfig";
import { ConsultaResultRow } from "../types/consulta";
import { z } from "zod";

// ---------------------------
// 1) Validación de entrada
// ---------------------------
const consultaRequestSchema = z.object({
  queryId: z.string(),
  params: z
    .record(z.string(), z.union([z.string(), z.number()]))
    .optional()
    .default({})
});

export const runConsulta = async (req: Request, res: Response) => {
  try {
    // 2) Validar body
    const { queryId, params } = consultaRequestSchema.parse(req.body);

    // 3) Buscar la consulta en el config
    const consulta = consultasConfig.find((c) => c.id === queryId);
    if (!consulta)
      return res.status(400).json({ message: "Consulta no encontrada" });

    // 4) Enviar los params al spMap
    const spParams = consulta.spMap(params);

    // 5) Ejecutar la función en PostgreSQL
    const queryText = `
      SELECT * FROM fn_consulta_inteligente(
        $1, $2, $3, $4, $5, $6, $7
      )
    `;

    const queryValues = [
      spParams.tipo_estacion,
      spParams.tipo_combustible,
      spParams.provincia,
      spParams.comunidad,
      spParams.distancia_max_km,
      spParams.orden,
      spParams.limite
    ];

    const result = await pool.query(queryText, queryValues);

    const data: ConsultaResultRow[] = result.rows;

    return res.json({ data });
  } catch (err: any) {
    console.error("Error en runConsulta:", err);

    // Error de validación (Zod)
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        message: "Datos inválidos",
        errors: err.issues
      });
    }

    return res.status(500).json({
      message: err.message || "Error desconocido"
    });
  }
};
