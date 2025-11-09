const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const cameraRoutes = require('./routes/cameras');
const recordingRoutes = require('./routes/recordings');
const streamRoutes = require('./routes/streams');
const healthRoutes = require('./routes/health');
const cleanupService = require('./services/cleanupService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Static files
app.use('/recordings', express.static(path.join(__dirname, '../recordings')));

// Routes
app.use('/api/cameras', cameraRoutes);
app.use('/api/recordings', recordingRoutes);
app.use('/api/streams', streamRoutes);
app.use('/api/health', healthRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'MediaMTX Video Wall System API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      cameras: '/api/cameras',
      recordings: '/api/recordings',
      streams: '/api/streams',
      health: '/api/health'
    }
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: err.status || 500
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: 'Endpoint not found',
      status: 404
    }
  });
});

// Start cleanup service
cleanupService.start();

// Start server
app.listen(PORT, () => {
  console.log(`MediaMTX Backend API running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log(`MediaMTX API: ${process.env.MEDIAMTX_API_URL}`);
});

module.exports = app;
