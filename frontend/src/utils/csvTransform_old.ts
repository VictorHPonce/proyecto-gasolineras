import type { IngestRow } from "../types/ingest";

export type RawRow = Record<string, string | undefined>;

export function normalizeHeader(h: string): string {
  return h.trim().replace(/\t/g, "").normalize("NFKC").toLowerCase();
}

export function toNumber(s?: string | null): number | undefined {
  if (!s) return undefined;
  const cleaned = s.trim().replace(/\./g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

export function parseDate(s?: string | null): string {
  // Usamos fecha actual por defecto si no hay campo de fecha en el CSV
  if (!s) return new Date().toISOString();
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

export function rowToRecords(row: RawRow, headerMap: string[]): IngestRow[] {
  const r: Record<string, string | undefined> = {};
  for (const h of headerMap) {
    r[normalizeHeader(h)] = (row[h] ?? "").trim();
  }

const base = {
  provincia: r["provincia"] || "DESCONOCIDA",
  municipio: r["municipio"] || "DESCONOCIDO",
  localidad: r["localidad"] || "",
  operadora_nombre: r["rótulo"] || r["rotulo"] || "DESCONOCIDO",
  rem: r["rem."] || r["rem"] || "",
  tipo_estacion: r["tipo venta"] || "GENÉRICA",
  codigo_postal: r["código postal"] || r["codigo postal"] || "",
  direccion: r["dirección"] || r["direccion"] || "",
  margen: r["margen"] || undefined,
  latitud: toNumber(r["latitud"]),
  longitud: toNumber(r["longitud"]),
  horario: r["horario"] || undefined,
  tipo_servicio: r["tipo servicio"] || r["tipo venta"] || undefined,
} as unknown as IngestRow;


  //  Columnas de precios que efectivamente están en tu CSV
  const fuelCols = [
    "precio gasolina 95 e5",
    "precio gasolina 95 e10",
    "precio gasóleo a",
    "precio gasóleo b",
    "precio gasóleo de uso marítimo",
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
    const raw = r[fc];
    const precio = toNumber(raw);
    if (precio !== undefined && precio > 0) {
      records.push({
        ...base,
        carburante: fc.replace("precio ", "").trim(),
        precio,
        fecha_actualizacion: parseDate(),
      });
    }
  }

  return records;
}
