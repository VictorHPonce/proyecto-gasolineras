import { useState } from "react";
import ConsultaModal from "./ConsultaModal";
import ConsultaInteligente from "./ConsultaInteligente";
import { consultasConfig } from "../config/consultasConfig";

const HomeDashboard = () => {

  const [openQuery, setOpenQuery] = useState<string | null>(null);
  const [params, setParams] = useState<Record<string, string | number>>({});

  const handleRunConsulta = (queryId: string, params: Record<string, string | number>) => {
    setOpenQuery(queryId);
    setParams(params);
  };

  return (
    <div className="p-6 space-y-4 max-w-4xl mx-auto">

      <h1 className="text-3xl font-bold mb-4 text-center">
        Dashboard Consultas Gasolineras
      </h1>

      <ConsultaInteligente
        consultas={consultasConfig}
        onRun={handleRunConsulta}
      />

      {openQuery && (
        <ConsultaModal
          queryId={openQuery}
          params={params}
          consultas={consultasConfig}
          onClose={() => setOpenQuery(null)}
        />
      )}

    </div>
  );
};

export default HomeDashboard;
