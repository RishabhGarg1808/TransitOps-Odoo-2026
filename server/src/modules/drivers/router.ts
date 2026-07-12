import { Router, Request, Response, NextFunction } from 'express';
import { driverSchema, driverStatusSchema } from 'shared';
import { DriverService } from './service.js';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const statusQuery = req.query.status as string;
    const statusParsed = statusQuery ? driverStatusSchema.parse(statusQuery) : undefined;

    const drivers = await DriverService.getAll({
      status: statusParsed,
    });
    res.json(drivers);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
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

router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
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

export default router;
