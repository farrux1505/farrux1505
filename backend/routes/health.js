const express = require('express');
const router = express.Router();
const axios = require('axios');

const MEDIAMTX_API_URL = process.env.MEDIAMTX_API_URL || 'http://localhost:9997';

// Health check
router.get('/', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      backend: 'ok',
      mediamtx: 'unknown'
    }
  };

  // Check MediaMTX
  try {
    await axios.get(`${MEDIAMTX_API_URL}/v3/config/global/get`, { timeout: 3000 });
    health.services.mediamtx = 'ok';
  } catch (error) {
    health.services.mediamtx = 'error';
    health.status = 'degraded';
  }

  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
});

module.exports = router;
