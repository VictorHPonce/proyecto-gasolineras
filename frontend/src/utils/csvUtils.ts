import type { IngestRow } from "../types/ingest";

export type RawRow = Record<string, string | undefined>;

export function normalizeHeader(h: string): string {
  // quitar tabs invisibles, NBSP, normalizar acentos y pasar a minúsculas
  return h
    .replace(/\u00A0/g, " ")
    .replace(/\t/g, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // eliminar diacríticos
    .trim()
    .toLowerCase();
}

export function toNumber(s?: string | null): number | null {
  if (s === undefined || s === null) return null;
  const cleaned = String(s).trim().replace(/\./g, "").replace(",", ".");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseDateOrNull(s?: string | null): string | null {
  if (!s) return null;
  // si formato dd/mm/YYYY HH:MM
  const cleaned = String(s).replace(/\u00A0/g, " ").trim();
  const m = cleaned.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}:\d{2}))?/);
  if (m) {
    const d = m[1].padStart(2, "0");
    const mo = m[2].padStart(2, "0");
    const y = m[3];
    const t = m[4] ?? "00:00";
    return new Date(`${y}-${mo}-${d}T${t}:00Z`).toISOString();
  }
  const parsed = new Date(cleaned);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null;
}

/**
 * Encontrar la línea donde empiezan las cabeceras.
 * Quitamos todas las líneas previas (Fecha:, Descripción:, Siglas:)
 */
export function stripMetadataAndReturnCsvText(text: string): string {
  const lines = text.split(/\r\n|\n/);
  let start = 0;
  for (let i = 0; i < Math.min(lines.length, 12); i++) {
    const ln = lines[i].toLowerCase();
    // heurística: cabecera contiene 'provincia' y 'municipio'
    if (ln.includes("provincia") && ln.includes("municipio")) {
      start = i;
      break;
    }
    // si línea ya contiene 'provincia' y no está en primeros 12 -> still detect
    if (i === Math.min(lines.length, 12) - 1) {
      // fallback: try find anywhere
      const idx = lines.findIndex(x => x.toLowerCase().includes("provincia") && x.toLowerCase().includes("municipio"));
      if (idx >= 0) start = idx;
    }
  }
  return lines.slice(start).join("\n");
}

/**
 * Normaliza headers y devuelve un array de cabeceras originales (orden)
 * además de un map de normalized->originalName (para buscar)
 */
export function buildHeaderMap(originalHeaders: string[]): { headers: string[]; map: Record<string,string> } {
  const seen = new Map<string, number>();
  const headers: string[] = [];
  const map: Record<string,string> = {};

  for (const h of originalHeaders) {
    const nh = normalizeHeader(h || "");
    // si está vacío ignorar (columnas vacías)
    if (!nh) continue;
    let unique = nh;
    if (seen.has(nh)) {
      const count = (seen.get(nh) || 0) + 1;
      seen.set(nh, count);
      unique = `${nh}_${count}`;
    } else {
      seen.set(nh, 1);
    }
    headers.push(h); // mantener original header name (tal cual) para Papaparse lookup
    map[unique] = h;
  }

  return { headers, map };
}

/**
 * Convierte una fila Raw (papaparse row) en uno o varios IngestRow (uno por carburante encontrado)
 * Con los nombres de columnas normalizados en minúscula sin diacríticos.
 */


export function rowToRecords(row: RawRow, headerNames: string[]): IngestRow[] {
  // crear mapa normalizado -> valor
  const r: Record<string, string | undefined> = {};
  for (const h of headerNames) {
    const nh = normalizeHeader(h);
    r[nh] = (row[h] ?? "").trim();
  }

  const base = {
  provincia: r["provincia"] || "DESCONOCIDA",
  municipio: r["municipio"] || "DESCONOCIDO",
  localidad: r["localidad"] || "",
  operadora: r["rótulo"] || r["rotulo"] || "DESCONOCIDO",
  rem: r["rem."] || r["rem"] || "",
  tipo_estacion: r["tipo venta"]?.trim() || "GENÉRICA",
  codigo_postal: r["código postal"] || r["codigo postal"] || "",
  direccion: r["dirección"] || r["direccion"] || "",
  margen: r["margen"]?.trim() || "",
  latitud: toNumber(r["latitud"]) || null,
  longitud: toNumber(r["longitud"]) || null,
  horario: r["horario"] || null,
  tipo_servicio: r["tipo servicio"] || r["tipo venta"] || null,
  };

  // columnas de carburantes que consideramos (añade las que necesites)
  const fuelCols = [
    "precio gasolina 95 e5",
    "precio gasolina 95 e10",
    "precio gasolina 95 e5 premium",
    "precio gasolina 98 e5",
    "precio gasolina 98 e10",
    "precio gasóleo a",
    "precio gasoleo a",
    "precio gasóleo b",
    "precio gasoleo b",
    "precio gasóleo c",
    "precio gasoleo c",
    "precio gasóleo premium",
    "precio gasoleo premium",
    "precio gasóleo de uso marítimo",
    "precio gasoleo de uso maritimo",
    "precio gasolina 95 e25",
    "precio gasolina 95 e85",
    "precio adblue",
    "precio diesel renovable",
    "precio gasolina renovable",
    "precio metanol",
    "precio amoniaco",
    "precio bgnc",
    "precio bgnl",
  ];

  const records: IngestRow[] = [];

  for (const fc of fuelCols) {
    const precioRaw = r[fc];
    const precio = toNumber(precioRaw);
    if (precio !== null && !Number.isNaN(precio)) {
      const carburanteName = fc.replace(/^precio\s+/, "").trim();
      records.push({
        ...base,
        carburante: carburanteName,
        precio,
      } as IngestRow);
    }
  }

  return records;
}
