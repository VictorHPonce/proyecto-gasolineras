export type ConsultaParam = {
  name: string;
  label: string;
  type: "text" | "number" | "select";
  options?: string[];
};

export type ConsultaConfig = {
  id: string;
  label: string;
  params: ConsultaParam[];
  spMap: (params?: Record<string, string | number>) => SpParams;
};

export type SpParams = {
  tipo_estacion: string | null;
  tipo_combustible: string | null;
  provincia: string | null;
  comunidad: string | null;
  distancia_max_km: number | null;
  orden: "min" | "max" | null;
  limite: number;
};

export type ConsultaResultRow = Record<string, any>; // aquí puedes tiparlo más adelante según vw_estaciones
