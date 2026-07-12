import { Router, Request, Response, NextFunction } from 'express';
import { vehicleSchema, vehicleStatusSchema } from 'shared';
import { VehicleService } from './service.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/requireRole.js';

const router = Router();

// Require auth for all vehicle endpoints
router.use(requireAuth);


router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const statusQuery = req.query.status as string;
    const typeQuery = req.query.type as string;
    const regionQuery = req.query.region as string;

    const statusParsed = statusQuery ? vehicleStatusSchema.parse(statusQuery) : undefined;

    const vehicles = await VehicleService.getAll({
      status: statusParsed,
      type: typeQuery,
      region: regionQuery,
    });
    res.json(vehicles);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole(['fleet_manager']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = vehicleSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const vehicle = await VehicleService.create(parseResult.data);
    res.status(201).json(vehicle);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireRole(['fleet_manager']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    // For update, allow partial values
    const parseResult = vehicleSchema.partial().safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const updated = await VehicleService.update(id, parseResult.data);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
