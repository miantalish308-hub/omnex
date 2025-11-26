import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getAllFabricStock, getFabricLedger, issueFabric } from '../controllers/fabric.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllFabricStock);
router.get('/:id/ledger', getFabricLedger);
router.post('/issue', issueFabric);

export default router;

