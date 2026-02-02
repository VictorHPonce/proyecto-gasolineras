import type { IngestRow } from "../types/ingest";

const API_V1 = import.meta.env.VITE_API_URL || "http://localhost:5000/api/bulk";
const API_V2 = import.meta.env.VITE_API_URL_V2 || "http://localhost:5000/api/ingest-v2";

/* ----------------------------- V1 - INSERT ----------------------------- */
export async function sendBatchV1(rows: IngestRow[]) {
  const res = await fetch(API_V1, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

/* ----------------------------- V2 - UPSERT ----------------------------- */
export async function sendBatchV2(rows: IngestRow[]) {
  const res = await fetch(API_V2, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}


// export async function sendAll(records: IngestRow[], batchSize = 200) {
//   for (let i = 0; i < records.length; i += batchSize) {
//     const chunk = records.slice(i, i + batchSize);
//     let attempt = 0;
//     while (attempt < 3) {
//       try {
//         const r = await sendBatch(chunk);
//         console.log("batch ok", i, r);
//         break;
//       } catch (e) {
//         attempt++;
//         console.warn("retry", attempt, e);
//         if (attempt === 3) throw e;
//         await new Promise((res) => setTimeout(res, 1000 * attempt));
//       }
//     }
//   }
// }
