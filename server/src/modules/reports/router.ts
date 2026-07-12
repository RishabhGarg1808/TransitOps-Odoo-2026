import { Router, Request, Response, NextFunction } from 'express';
import { ReportsService, ReportFilters } from './service.js';
import { VehicleStatus } from '@prisma/client';

const router = Router();

const getFilters = (req: Request): ReportFilters => {
  const filters: ReportFilters = {};
  if (req.query.status) {
    filters.status = req.query.status as VehicleStatus;
  }
  if (req.query.type) {
    filters.type = req.query.type as string;
  }
  if (req.query.startDate) {
    filters.startDate = req.query.startDate as string;
  }
  if (req.query.endDate) {
    filters.endDate = req.query.endDate as string;
  }
  if (req.query.region) {
    filters.region = req.query.region as string;
  }
  return filters;
};

router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = getFilters(req);
    const data = await ReportsService.getDashboard(filters);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/fleet-utilization', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = getFilters(req);
    const data = await ReportsService.getFleetUtilization(filters);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/export.csv', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = getFilters(req);
    const csv = await ReportsService.getExportCSV(filters);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=fleet-report.csv');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/monthly-costs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const months = parseInt(req.query.months as string) || 6;
    const data = await ReportsService.getMonthlyOperationalCosts(months);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;

