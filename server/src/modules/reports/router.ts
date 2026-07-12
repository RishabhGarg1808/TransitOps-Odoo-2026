import { Router, Request, Response, NextFunction } from 'express';
import { ReportsService } from './service.js';

const router = Router();

router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await ReportsService.getDashboard();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/fleet-utilization', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await ReportsService.getFleetUtilization();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/export.csv', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const csv = await ReportsService.getExportCSV();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=fleet-report.csv');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

export default router;
