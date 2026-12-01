import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { env } from './config/env';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './routes/auth';
import productRoutes from './routes/product';
import bidRoutes from './routes/bid';
import transactionRoutes from './routes/transaction';
import walletRoutes from './routes/wallet';
import paymentRoutes from './routes/payment';
import rewardRoutes from './routes/reward';
import equipmentRoutes from './routes/equipment';
import marketRoutes from './routes/market';
import aiRoutes from './routes/ai';
import adminRoutes from './routes/admin';
import notificationRoutes from './routes/notification';
import invoiceRoutes from './routes/invoices';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const allowedOrigins = [
    env.clientUrl,
    'http://localhost',
    'https://localhost',
    'capacitor://localhost',
    'http://localhost:5173',
  ];
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
    })
  );
  app.use(morgan(env.isDev ? 'dev' : 'combined'));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'AgriConnect AI API',
      status: 'healthy',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/bids', bidRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/rewards', rewardRoutes);
  app.use('/api/equipment', equipmentRoutes);
  app.use('/api/market', marketRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/invoices', invoiceRoutes);

  app.use(errorHandler);
  return app;
}
