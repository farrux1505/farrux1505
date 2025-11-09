const express = require('express');
const router = express.Router();
const configManager = require('../utils/configManager');
const axios = require('axios');

// Get all cameras
router.get('/', async (req, res, next) => {
  try {
    const cameras = await configManager.getAllCameras();
    res.json({
      success: true,
      count: cameras.length,
      data: cameras
    });
  } catch (error) {
    next(error);
  }
});

// Get single camera
router.get('/:id', async (req, res, next) => {
  try {
    const camera = await configManager.getCamera(req.params.id);
    if (!camera) {
      return res.status(404).json({
        success: false,
        error: 'Camera not found'
      });
    }
    res.json({
      success: true,
      data: camera
    });
  } catch (error) {
    next(error);
  }
});

// Add new camera
router.post('/', async (req, res, next) => {
  try {
    const { id, name, ip, username, password, rtspPath, port, group, rtspTransport, record, sourceOnDemand } = req.body;

    // Validation
    if (!id || !name || !ip) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: id, name, ip'
      });
    }

    // Check if camera with this ID already exists
    const existingCamera = await configManager.getCamera(id);
    if (existingCamera) {
      return res.status(409).json({
        success: false,
        error: 'Camera with this ID already exists'
      });
    }

    // Build RTSP URL
    const rtspPort = port || 554;
    const path = rtspPath || '/stream1';
    const credentials = username && password ? `${username}:${password}@` : '';
    const rtspUrl = `rtsp://${credentials}${ip}:${rtspPort}${path}`;

    const camera = {
      id,
      name,
      ip,
      username,
      rtspUrl,
      group: group || 'default',
      rtspTransport: rtspTransport || 'tcp',
      record: record !== false,
      sourceOnDemand: sourceOnDemand !== false
    };

    // Test connection (optional, can be slow)
    if (req.query.testConnection === 'true') {
      try {
        // You could use ffprobe here to test the connection
        // For now, we'll just add the camera
      } catch (testError) {
        console.error('Connection test failed:', testError);
      }
    }

    const result = await configManager.addCamera(camera);

    res.status(201).json({
      success: true,
      message: 'Camera added successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
});

// Update camera
router.put('/:id', async (req, res, next) => {
  try {
    const camera = await configManager.getCamera(req.params.id);
    if (!camera) {
      return res.status(404).json({
        success: false,
        error: 'Camera not found'
      });
    }

    const updates = req.body;
    const result = await configManager.updateCamera(req.params.id, updates);

    res.json({
      success: true,
      message: 'Camera updated successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
});

// Delete camera
router.delete('/:id', async (req, res, next) => {
  try {
    const camera = await configManager.getCamera(req.params.id);
    if (!camera) {
      return res.status(404).json({
        success: false,
        error: 'Camera not found'
      });
    }

    await configManager.removeCamera(req.params.id);

    res.json({
      success: true,
      message: 'Camera deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Test camera connection
router.post('/:id/test', async (req, res, next) => {
  try {
    const camera = await configManager.getCamera(req.params.id);
    if (!camera) {
      return res.status(404).json({
        success: false,
        error: 'Camera not found'
      });
    }

    // Test by checking MediaMTX API
    try {
      const mediamtxUrl = process.env.MEDIAMTX_API_URL || 'http://localhost:9997';
      const response = await axios.get(`${mediamtxUrl}/v3/paths/list`);

      const pathExists = response.data.items?.some(item => item.name === camera.id);

      res.json({
        success: true,
        connected: pathExists,
        message: pathExists ? 'Camera is connected' : 'Camera is not currently streaming'
      });
    } catch (error) {
      res.json({
        success: false,
        connected: false,
        error: error.message
      });
    }
  } catch (error) {
    next(error);
  }
});

module.exports = router;
