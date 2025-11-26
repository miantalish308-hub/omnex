import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { getAllDyeingProcesses, createDyeingProcess, updateDyeingReceived } from '../controllers/dyeing.controller';

const router = Router();
router.use(authenticate);

router.get('/', getAllDyeingProcesses);
router.post('/', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER), createDyeingProcess);
router.put('/:id/received', authorize(UserRole.ADMIN, UserRole.PRODUCTION_MANAGER, UserRole.STORE_MANAGER), updateDyeingReceived);

export default router;

