import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { generateBarcode, scanBarcode, printBarcodes } from '../controllers/barcode.controller';

const router = Router();
router.use(authenticate);

router.post('/generate', generateBarcode);
router.post('/scan', scanBarcode);
router.post('/print', printBarcodes);

export default router;

