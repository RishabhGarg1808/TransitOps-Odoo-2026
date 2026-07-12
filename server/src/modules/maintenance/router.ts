import { Router, Request, Response, NextFunction } from 'express';
import { maintenanceLogSchema } from 'shared';
import { MaintenanceService } from './service.js';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await MaintenanceService.getAll();
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = maintenanceLogSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const log = await MaintenanceService.create(parseResult.data);
    res.status(201).json(log);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/close', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { cost } = req.body;
    
    if (cost === undefined || typeof cost !== 'number' || cost < 0) {
      res.status(400).json({ error: 'cost must be a non-negative number' });
      return;
    }

    const log = await MaintenanceService.close(id, cost);
    res.json(log);
  } catch (err) {
    next(err);
  }
});

export default router;
