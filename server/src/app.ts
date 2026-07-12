import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRouter from './modules/auth/router.js';
import vehicleRouter from './modules/vehicles/router.js';
import driverRouter from './modules/drivers/router.js';
import tripRouter from './modules/trips/router.js';
import maintenanceRouter from './modules/maintenance/router.js';
import fuelExpenseRouter from './modules/fuel-expense/router.js';
import reportsRouter from './modules/reports/router.js';
import { errorHandler } from './middleware/errorHandler.js';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check route
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Register routes
app.use('/auth', authRouter);
app.use('/vehicles', vehicleRouter);
app.use('/drivers', driverRouter);
app.use('/trips', tripRouter);
app.use('/maintenance', maintenanceRouter);
app.use('/', fuelExpenseRouter); // Contains /fuel-logs and /expenses
app.use('/reports', reportsRouter);

// Global Error Handler Middleware
app.use(errorHandler);

// Only start the server if not imported (e.g. for testing)
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

export default app;
