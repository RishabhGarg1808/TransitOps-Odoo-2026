import { Router, Request, Response, NextFunction } from 'express';
import { tripSchema, tripStatusSchema } from 'shared';
import { TripService } from './service.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const statusQuery = req.query.status as string;
    const statusParsed = statusQuery ? tripStatusSchema.parse(statusQuery) : undefined;

    let driverIdFilter = req.query.driverId as string;
    if (req.user?.role === 'driver') {
      driverIdFilter = req.user.driverId || 'non-existent-id';
    }

    const trips = await TripService.getAll({
      status: statusParsed,
      driverId: driverIdFilter,
    });
    res.json(trips);
  } catch (err) {
    next(err);
  }
});

router.get('/available-vehicles', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vehicles = await TripService.getAvailableVehicles();
    res.json(vehicles);
  } catch (err) {
    next(err);
  }
});

router.get('/available-drivers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const drivers = await TripService.getAvailableDrivers();
    res.json(drivers);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = tripSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const trip = await TripService.create({
      ...parseResult.data,
      creator_id: req.user?.userId,
    });
    res.status(201).json(trip);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/dispatch', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const trip = await TripService.dispatch(id);
    res.json(trip);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/complete', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { actual_distance, fuel_liters, fuel_cost } = req.body;
    if (actual_distance === undefined || typeof actual_distance !== 'number' || actual_distance < 0) {
      res.status(400).json({ error: 'actual_distance must be a non-negative number' });
      return;
    }

    const litersParsed = fuel_liters ? Number(fuel_liters) : undefined;
    const costParsed = fuel_cost ? Number(fuel_cost) : undefined;

    const trip = await TripService.complete(id, actual_distance, litersParsed, costParsed);
    res.json(trip);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const trip = await TripService.cancel(id);
    res.json(trip);
  } catch (err) {
    next(err);
  }
});

export default router;
