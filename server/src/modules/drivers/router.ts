import { Router, Request, Response, NextFunction } from 'express';
import { driverSchema, driverStatusSchema } from 'shared';
import { DriverService } from './service.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/requireRole.js';

const router = Router();

// Require auth for all driver endpoints
router.use(requireAuth);

router.get('/', requireRole(['fleet_manager', 'safety_officer']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const statusQuery = req.query.status as string;
    const statusParsed = statusQuery ? driverStatusSchema.parse(statusQuery) : undefined;

    const expiredQuery = req.query.expired as string;
    const expiredParsed = expiredQuery === 'true' ? true : expiredQuery === 'false' ? false : undefined;

    const drivers = await DriverService.getAll({
      status: statusParsed,
      expired: expiredParsed,
    });
    res.json(drivers);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole(['fleet_manager']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = driverSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const driver = await DriverService.create(parseResult.data);
    res.status(201).json(driver);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireRole(['fleet_manager', 'safety_officer']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const parseResult = driverSchema.partial().safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const updated = await DriverService.update(id, parseResult.data);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (req.user?.role === 'driver' && req.user.driverId !== id) {
      res.status(403).json({ error: 'Access Denied: Drivers can only view their own record' });
      return;
    }

    const driver = await DriverService.getById(id);
    res.json(driver);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/send-reminder', requireRole(['safety_officer', 'fleet_manager']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const driver = await DriverService.getById(id);
    console.log(`[EMAIL SEND SIMULATION] Sending license expiry reminder email to driver ${driver.name} (License Expiry: ${driver.license_expiry.toDateString()})`);
    res.json({ message: `License expiry reminder email sent to ${driver.name} successfully!` });
  } catch (err) {
    next(err);
  }
});

export default router;
