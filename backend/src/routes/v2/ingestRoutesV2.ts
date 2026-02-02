import { Router } from "express";
import { ingestBatchV2 } from "../../controllers/v2/ingestControllerV2";

const router = Router();

router.post("/", ingestBatchV2);

export default router;
