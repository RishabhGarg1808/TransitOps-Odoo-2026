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
import documentsRouter from './modules/documents/router.js';
import { errorHandler } from './middleware/errorHandler.js';

// Load environment variables
dotenv.config();

const app = express();
// Increase body limit to support base64 document uploads
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

const port = process.env.PORT || 4000;

// Middleware
app.use(cors());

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
app.use('/documents', documentsRouter);

// Global Error Handler Middleware
app.use(errorHandler);

// Only start the server if not imported (e.g. for testing)
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

export default app;
