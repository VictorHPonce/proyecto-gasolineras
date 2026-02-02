import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import ingestRoutes from './routes/ingestRoutes';
import ingestRoutesV2 from './routes/v2/ingestRoutesV2';
import consultaRoutes from './routes/consultaRoutes';


dotenv.config();

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://172.27.222.114:3000"
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS no permitido para ${origin}`));
  },
  credentials: true
}));

app.use(express.json({ limit: '20mb' }));

app.use('/api/ingest', ingestRoutes);
app.use("/api/ingest-v2", ingestRoutesV2);
app.use("/api/consulta", consultaRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Backend corriendo en http://localhost:${PORT}/api/ingest`);
});
