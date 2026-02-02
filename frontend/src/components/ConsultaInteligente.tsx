import React, { useState } from "react";
import type { ConsultaConfig } from "../types/consulta";

type Props = {
  consultas: ConsultaConfig[];
  onRun: (queryId: string, params: Record<string, string | number>) => void;
};

const ConsultaInteligente: React.FC<Props> = ({ consultas, onRun }) => {
  const [selectedConsulta, setSelectedConsulta] = useState<string>(consultas[0].id);
  const [paramValues, setParamValues] = useState<Record<string, string | number>>({});

  const currentConsulta = consultas.find((c) => c.id === selectedConsulta)!;

  const handleParamChange = (name: string, value: string | number) => {
    setParamValues((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="flex flex-col gap-4 p-6 rounded-2xl bg-black/60 border border-cyan-400 shadow-lg backdrop-blur-md">
      <div className="flex flex-col gap-1">
        <label className="text-white font-semibold">Selecciona consulta:</label>
        <select
          value={selectedConsulta}
          onChange={(e) => setSelectedConsulta(e.target.value)}
          className="p-2 rounded bg-white/90 text-black focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          {consultas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {currentConsulta.params.map((p) => (
        <div key={p.name} className="flex flex-col gap-1">
          <label className="text-white font-medium">{p.label}:</label>
          {p.type === "select" ? (
            <select
              value={paramValues[p.name] ?? ""}
              onChange={(e) => handleParamChange(p.name, e.target.value)}
              className="p-2 rounded bg-white/90 text-black focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              <option value="">Seleccione</option>
              {p.options?.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={p.type}
              value={paramValues[p.name] ?? ""}
              onChange={(e) =>
                handleParamChange(
                  p.name,
                  p.type === "number" ? Number(e.target.value) : e.target.value
                )
              }
              className="p-2 rounded bg-white/90 text-black focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
          )}
        </div>
      ))}

      <button
        onClick={() => onRun(selectedConsulta, paramValues)}
        className="mt-4 bg-green-500 hover:bg-green-400 text-white font-bold py-2 rounded shadow-md transition-colors"
      >
        Ejecutar
      </button>
    </div>
  );
};

export default ConsultaInteligente;
