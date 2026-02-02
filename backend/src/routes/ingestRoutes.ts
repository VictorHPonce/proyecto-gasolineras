import { Router } from 'express';
import { ingestBatch } from '../controllers/ingestController';


const router = Router();

router.post('/', ingestBatch);

export default router;
