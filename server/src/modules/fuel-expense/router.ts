import { Router, Request, Response, NextFunction } from 'express';
import { fuelLogSchema, expenseSchema } from 'shared';
import { FuelExpenseService } from './service.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

// Require auth for all fuel expense endpoints
router.use(requireAuth);

router.get('/fuel-logs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    let driverIdFilter = req.query.driverId as string;
    if (req.user?.role === 'driver') {
      driverIdFilter = req.user.driverId || 'non-existent-id';
    }
    const logs = await FuelExpenseService.getFuelLogs({ driverId: driverIdFilter });
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

router.post('/fuel-logs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = fuelLogSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const log = await FuelExpenseService.createFuelLog(parseResult.data);
    res.status(201).json(log);
  } catch (err) {
    next(err);
  }
});

router.get('/expenses', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const expenses = await FuelExpenseService.getExpenses();
    res.json(expenses);
  } catch (err) {
    next(err);
  }
});

router.post('/expenses', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = expenseSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const expense = await FuelExpenseService.createExpense(parseResult.data);
    res.status(201).json(expense);
  } catch (err) {
    next(err);
  }
});

router.get('/operational-costs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const costs = await FuelExpenseService.getOperationalCosts();
    res.json(costs);
  } catch (err) {
    next(err);
  }
});

export default router;
