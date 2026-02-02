import { useEffect, useState } from "react";
import TablaResultados from "./TablaResultados";
import { fetchConsulta } from "../services/consultaService";
import type { ConsultaConfig, ConsultaResultRow, SPParams } from "../types/consulta";

type Props = {
  queryId: string;
  params?: Record<string, string | number | null>;
  consultas: ConsultaConfig[];
  onClose: () => void;
};

export default function ConsultaModal({
  queryId,
  params,
  consultas,
  onClose
}: Props) {
  const [data, setData] = useState<ConsultaResultRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const consulta = consultas.find((c) => c.id === queryId);

  useEffect(() => {
    const fetchData = async () => {
      if (!consulta) {
        setError("Consulta no encontrada");
        return;
      }

      setLoading(true);
      setError("");

      try {
        // 1) Generar parámetros según el SP
        const spParams: SPParams = consulta.spMap(params ?? {});

        // 2) Eliminar null y undefined
        const filteredParams = Object.fromEntries(
          Object.entries(spParams).filter(([, v]) => v !== null && v !== undefined)
        ) as unknown as SPParams;

        // 3) Hacer la consulta al backend
        const response = await fetchConsulta<ConsultaResultRow>(queryId, filteredParams);

        setData(response.data);
      } catch (err) {
        if (err instanceof Error) setError(err.message);
        else setError("Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [queryId, params, consulta]);

  return (
    <div
      className="fixed inset-0 bg-black/40 flex justify-center items-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-[#0a0a0a] text-white p-6 rounded-2xl border border-cyan-400 shadow-xl max-w-4xl w-full max-h-[80vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="mb-4 text-red-400 font-bold" onClick={onClose}>
          ✖ Cerrar
        </button>

        <h2 className="text-2xl font-bold mb-4">
          {consulta?.label ?? "Resultado"}
        </h2>

        {loading && <p>Cargando...</p>}
        {error && <p className="text-red-500">{error}</p>}
        {!loading && !error && data.length > 0 && (
          <TablaResultados data={data} />
        )}
        {!loading && !error && data.length === 0 && <p>No hay resultados.</p>}
      </div>
    </div>
  );
}
