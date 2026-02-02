export interface CsvRow {
  provincia: string;
  municipio: string;
  localidad: string;
  operadora_nombre: string;
  rem?: string;
  tipo_estacion: string;
  codigo_postal?: string;
  direccion?: string;
  margen?: string;
  latitud?: number;
  longitud?: number;
  horario?: string;
  tipo_servicio?: string;
  carburante: string;
  precio: number;
  fecha_actualizacion: string;
}
