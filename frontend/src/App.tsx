import { useState } from "react";
import CsvUploader from "./components/CsvUploader";
import ConsultaInteligente from "./components/ConsultaInteligente";
import ConsultaModal from "./components/ConsultaModal";
import { consultasConfig } from "./config/consultasConfig";

export default function App() {
  const [modalQueryId, setModalQueryId] = useState<string | null>(null);
  const [modalParams, setModalParams] = useState<Record<string, string | number>>({});

  const handleRunConsulta = (queryId: string, params: Record<string, string | number>) => {
    setModalQueryId(queryId);
    setModalParams(params);
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col items-center justify-start text-white p-8">

      {/* FONDO ANIMADO CYBERPUNK */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--tw-gradient-stops))] from-purple-900 via-black to-black"></div>
      <div className="absolute inset-0 opacity-40
        bg-[linear-gradient(#0ff2_2px,transparent_2px),linear-gradient(90deg,#0ff2_2px,transparent_2px)]
        bg-size-[40px_40px]
        animate-[moveGrid_10s_linear_infinite]
      "></div>

      <h1 className="text-5xl font-extrabold mb-10 z-10">Ingesta de Datos CSV con Postgresql - NodeJS - React</h1>

      <div className="w-full max-w-4xl z-10 bg-black/40 backdrop-blur-xl p-10 rounded-3xl border border-cyan-400/30 shadow-[0_0_35px_rgba(0,255,255,0.5)] mb-10">
        <CsvUploader />
      </div>

      <div className="w-full max-w-4xl z-10 bg-black/40 backdrop-blur-xl p-6 rounded-3xl border border-purple-400/30 shadow-[0_0_35px_rgba(255,0,255,0.5)]">
        <ConsultaInteligente consultas={consultasConfig} onRun={handleRunConsulta} />
      </div>

      {modalQueryId && (
        <ConsultaModal
          queryId={modalQueryId}
          params={modalParams}
          consultas={consultasConfig}
          onClose={() => setModalQueryId(null)}
        />
      )}
    </div>
  );
}
