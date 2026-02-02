import React, { useState } from "react";
import Papa, { type ParseResult } from "papaparse";
import {
  stripMetadataAndReturnCsvText,
  buildHeaderMap,
  rowToRecords,
} from "../utils/csvUtils";

import { sendBatchV1, sendBatchV2 } from "../services/ingestApi";
import type { IngestRow } from "../types/ingest";
import { Spinner } from "./Spinner";

export default function CsvUploader() {
  const [mode, setMode] = useState<"insert" | "upsert" | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string>("");
  const [readyCount, setReadyCount] = useState<number>(0);
  const [sending, setSending] = useState<boolean>(false);

  const BATCH_SIZE = 200;

  const resetAll = () => {
    setFile(null);
    setStatus("");
    setReadyCount(0);
    setSending(false);
    setMode(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      setFile(e.target.files[0]);
      setReadyCount(0); // limpiar registros previos
    }
  };

const sendRecords = async (records: IngestRow[]) => {
  setSending(true);
  setStatus("⏳ Enviando datos al servidor...");

  try {
    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE);

      if (mode === "insert") {
        await sendBatchV1(batch);
      } else {
        await sendBatchV2(batch);
      }
    }

    setStatus(
      `✔ Envío ${mode === "insert" ? "INSERT" : "UPSERT"} completado. ${records.length} registros ingresados.`
    );

    setReadyCount(0);
  } catch (err) {
    console.error("Error al enviar batches", err);
    const msg = err instanceof Error ? err.message : JSON.stringify(err);
    setStatus(`❌ Error al enviar los datos: ${msg}`);
  } finally {
    setSending(false);
  }
};


  const handlePreviewAndSend = async () => {
    if (!mode) {
      setStatus("❌ Elige Insert o Upsert antes de enviar.");
      return;
    }
    if (!file) {
      setStatus("❌ Selecciona un archivo CSV primero.");
      return;
    }

    setStatus("🔎 Preprocesando archivo...");

    try {
      const text = await file.text();
      const cleaned = stripMetadataAndReturnCsvText(text);

      // Leer header
      const headerParse: ParseResult<Record<string, string>> = Papa.parse(cleaned, {
        preview: 1,
        header: true,
        delimiter: ";",
        skipEmptyLines: true,
      });

      const rawHeaders =
        headerParse.meta.fields?.map(String) ||
        Object.keys(headerParse.data[0] || {});

      if (!rawHeaders.length) {
        setStatus("❌ No pude leer la cabecera del CSV.");
        return;
      }

      buildHeaderMap(rawHeaders);

      setStatus("📄 Leyendo filas...");

      Papa.parse<Record<string, string>>(cleaned, {
        header: true,
        delimiter: ";",
        skipEmptyLines: true,
        chunkSize: 1024 * 1024,

        complete: async (results) => {
          const records: IngestRow[] = [];

          results.data.forEach((row) => {
            const recs = rowToRecords(row, rawHeaders);
            records.push(...recs);
          });

          setReadyCount(records.length);
          setStatus(`✔ Archivo procesado. ${records.length} registros listos.`);

          if (records.length === 0) return;

          // 👉 Enviar al servidor
          await sendRecords(records);
        },
      });
    } catch (err) {
      console.error("Error CSV:", err);
      setStatus("❌ Error procesando archivo CSV.");
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-12 p-6 
    bg-linear-to-br from-slate-800 via-slate-900 to-black 
    text-white rounded-2xl shadow-[0_0_30px_rgba(0,255,180,0.15)] 
    backdrop-blur-xl border border-slate-700">

      <h2 className="text-2xl font-extrabold mb-4 text-center">
        Carga CSV Universal
      </h2>

      {/* Selector de archivo */}
      <div className="bg-white text-gray-800 rounded-lg p-4 mb-4">
        <input type="file" accept=".csv" onChange={handleFileChange} className="w-full" />
      </div>

      {/* Botones modo */}
      <div className="flex gap-3 mb-4">

        <button
          onClick={() => setMode("insert")}
          disabled={mode === "upsert"}
          className={`flex-1 py-2 rounded-lg text-white font-semibold transition
      ${mode === "insert"
              ? "bg-blue-600"
              : mode === "upsert"
                ? "bg-gray-500 cursor-not-allowed opacity-40"
                : "bg-blue-500/70 hover:bg-blue-400"}`}
        >
          INSERT (Bulk)
        </button>

        <button
          onClick={() => setMode("upsert")}
          disabled={mode === "insert"}
          className={`flex-1 py-2 rounded-lg text-white font-semibold transition
      ${mode === "upsert"
              ? "bg-purple-600"
              : mode === "insert"
                ? "bg-gray-500 cursor-not-allowed opacity-40"
                : "bg-purple-500/70 hover:bg-purple-400"}`}
        >
          UPSERT (SP)
        </button>

      </div>

      {/* Botones enviar / limpiar */}
      <div className="flex gap-3">
        <button
          onClick={handlePreviewAndSend}
          disabled={sending}
          className="flex-1 bg-emerald-500/90 hover:bg-emerald-400 text-white 
          font-semibold py-2 rounded-lg shadow-lg transition-all duration-200">
          {sending ? "Enviando..." : "Procesar y Enviar"}
        </button>

        <button
          onClick={resetAll}
          className="bg-gray-700/80 hover:bg-gray-600 text-white px-4 py-2 rounded-lg 
          shadow-md transition-all duration-200">
          Limpiar
        </button>
      </div>

      {/* Mensajes */}
      <div className="mt-4 text-center">
        <p className="text-sm">{status}</p>

        {/* Esta parte ya NO aparece después del envío */}
        {readyCount > 0 && !sending && (
          <p className="text-sm mt-2 text-emerald-300">
            Registros listos para enviar: {readyCount}
          </p>
        )}
      </div>
      {sending && (
        <div className="mt-4">
          <Spinner />
          <p className="text-center text-sm text-emerald-300">
            Insertando datos, por favor espera...
          </p>
        </div>
      )}

    </div>
  );
}
