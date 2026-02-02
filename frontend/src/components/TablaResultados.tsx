import type { ConsultaResultRow } from "../types/consulta";

type TablaResultadosProps<T extends ConsultaResultRow> = {
  data: T[];
};

const TablaResultados = <T extends ConsultaResultRow>({ data }: TablaResultadosProps<T>) => {
  if (!data.length) return null;

  const keys = Object.keys(data[0]) as (keyof T)[];

  return (
    <table className="min-w-full border border-gray-300">
      <thead>
        <tr>
          {keys.map((k) => (
            <th key={String(k)} className="border px-2 py-1 text-left bg-gray-100">
              {String(k)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={i}>
            {keys.map((k) => (
              <td key={String(k)} className="border px-2 py-1">
                {row[k] ?? ""}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default TablaResultados;
