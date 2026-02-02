export interface IngestRow {
  provincia?: string | null;
  municipio?: string | null;
  localidad?: string | null;
  codigo_postal?: string | null;
  direccion?: string | null;
  margen?: string | null;
  latitud?: number | null;
  longitud?: number | null;
  horario?: string | null;
  tipo_servicio?: string | null;
  operadora?: string | null;
  rem?: string | null;
  tipo_estacion?: string | null;
  carburante: string;
  precio: number;
  fecha_actualizacion?: string | null;
}
