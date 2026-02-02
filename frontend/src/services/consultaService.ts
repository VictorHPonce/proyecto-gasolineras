import type { ConsultaResultRow, SPParams } from "../types/consulta";


type ConsultaResponse<T extends ConsultaResultRow> = {
  data: T[];
  message?: string;
};


const API_URL = import.meta.env.VITE_API_CONSULTA_URL;

export const fetchConsulta = async <T extends ConsultaResultRow>(
  queryId: string,
  params: SPParams
): Promise<ConsultaResponse<T>> => {

  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      queryId,
      params
    }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));

  return json as ConsultaResponse<T>;
};

