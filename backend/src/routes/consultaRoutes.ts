import { Router } from "express";
import { runConsulta } from "../controllers/consultaController";

const router = Router();

router.post("/", runConsulta);

export default router;
