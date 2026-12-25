const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const connectDB = require('./config/db');
const { initRedis } = require('./config/redis');
const { startReminderWorker } = require('./workers/reminderWorker');
const reminderScheduler = require('./services/reminderScheduler');
const interviewResourceEngine = require('./services/interviewResourceEngine');
const logger = require('./utils/logger');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { apiLimiter } = require('./middleware/rateLimiter');

// Import Route Handlers
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const jobRoutes = require('./routes/jobRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const matchingRoutes = require('./routes/matchingRoutes');
const tailoringRoutes = require('./routes/tailoringRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const mockInterviewRoutes = require('./routes/mockInterviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const integrationRoutes = require('./routes/integrationRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const documentRoutes = require('./routes/documentRoutes');
const resourceAdminRoutes = require('./routes/resourceAdminRoutes');

const app = express();

// Security & Parsing Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));

const allowedOrigins = [
  'http://localhost:5173',
  ...(process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (health checks, curl, OAuth redirects)
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Global API Rate Limiter
app.use('/api', apiLimiter);

// Static uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'applyiq-backend',
    timestamp: new Date().toISOString()
  });
});

// API Routes Mounting
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/ai/resume', resumeRoutes);
app.use('/api/ai/matching', matchingRoutes);
app.use('/api/ai/tailoring', tailoringRoutes);
app.use('/api/ai/interviews', interviewRoutes);
app.use('/api/ai/mock-interviews', mockInterviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/integrations', integrationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/resources', resourceAdminRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Bootstrap server
const startServer = async () => {
  await connectDB();
  initRedis();
  startReminderWorker();
  reminderScheduler.initCronScheduler();
  // Seed curated company-role interview intelligence data
  await interviewResourceEngine.seedCuratedData();

  app.listen(PORT, () => {
    logger.info(`[Server] ApplyIQ Backend running in ${process.env.NODE_ENV || 'development'} on port ${PORT}`);
    logger.info(`[Server] Health check accessible at http://localhost:${PORT}/api/health`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = app;
