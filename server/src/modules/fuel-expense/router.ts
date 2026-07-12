import { Router, Request, Response, NextFunction } from 'express';
import { fuelLogSchema, expenseSchema } from 'shared';
import { FuelExpenseService } from './service.js';

const router = Router();

router.get('/fuel-logs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await FuelExpenseService.getFuelLogs();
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
