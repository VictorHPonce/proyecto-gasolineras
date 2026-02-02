export type SPParams = {
  tipo_estacion: string | null;
  tipo_combustible: string | null;
  provincia: string | null;
  comunidad: string | null;
  distancia_max_km: number | null;
  orden: "min" | "max" | null;
  limite: number;
};

export type ConsultaParam = {
  name: string;
  label: string;
  type: "text" | "number" | "select";
  options?: string[];
  optionsFromDB?: string; // dinámico
};

export type ConsultaConfig = {
  id: string;
  label: string;
  params: ConsultaParam[];
  spMap: (params: Record<string, string | number | null>) => SPParams;
};

export type ConsultaResultRow = Record<string, string | number | null>;
