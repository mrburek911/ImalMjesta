import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import * as zones from '../controllers/zonesController.js';

const router = Router();

router.get('/', zones.listZones);
router.get('/:id', zones.getZone);
// Only the municipality/admin can change zone data.
router.post('/', requireRole('admin'), zones.createZone);
router.put('/:id', requireRole('admin'), zones.updateZone);
router.delete('/:id', requireRole('admin'), zones.deleteZone);

export default router;
