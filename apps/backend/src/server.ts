import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Load environment variables
dotenv.config();

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { rateLimiter } from './middleware/rateLimiter';

// Import routes
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import entityRoutes from './routes/entity.routes';
import yarnRoutes from './routes/yarn.routes';
import knittingRoutes from './routes/knitting.routes';
import dyeingRoutes from './routes/dyeing.routes';
import fabricRoutes from './routes/fabric.routes';
import articleRoutes from './routes/article.routes';
import cuttingRoutes from './routes/cutting.routes';
import printingRoutes from './routes/printing.routes';
import bundlingRoutes from './routes/bundling.routes';
import salesRoutes from './routes/sales.routes';
import dispatchRoutes from './routes/dispatch.routes';
import ledgerRoutes from './routes/ledger.routes';
import paymentRoutes from './routes/payment.routes';
import chequeRoutes from './routes/cheque.routes';
import shipmentRoutes from './routes/shipment.routes';
import reportRoutes from './routes/report.routes';
import dashboardRoutes from './routes/dashboard.routes';
import barcodeRoutes from './routes/barcode.routes';

// Import logger
import logger from './utils/logger';

const app: Application = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Port
const PORT = process.env.PORT || 5000;
const API_VERSION = process.env.API_VERSION || 'v1';

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
const apiRouter = express.Router();

// Apply rate limiting to API routes
apiRouter.use(rateLimiter);

// Mount routes
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/entities', entityRoutes);
apiRouter.use('/yarn', yarnRoutes);
apiRouter.use('/knitting', knittingRoutes);
apiRouter.use('/dyeing', dyeingRoutes);
apiRouter.use('/fabric', fabricRoutes);
apiRouter.use('/articles', articleRoutes);
apiRouter.use('/cutting', cuttingRoutes);
apiRouter.use('/printing', printingRoutes);
apiRouter.use('/bundling', bundlingRoutes);
apiRouter.use('/sales', salesRoutes);
apiRouter.use('/dispatch', dispatchRoutes);
apiRouter.use('/ledger', ledgerRoutes);
apiRouter.use('/payments', paymentRoutes);
apiRouter.use('/cheques', chequeRoutes);
apiRouter.use('/shipments', shipmentRoutes);
apiRouter.use('/reports', reportRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/barcode', barcodeRoutes);

// Mount API router
app.use(`/api/${API_VERSION}`, apiRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Socket.IO connection
io.on('connection', (socket) => {
  logger.info(`Socket connected: ${socket.id}`);

  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// Make io accessible to routes
app.set('io', io);

// Start server
httpServer.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
  logger.info(`📚 API version: ${API_VERSION}`);
  logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
  logger.info(`📡 API base URL: http://localhost:${PORT}/api/${API_VERSION}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

export default app;

