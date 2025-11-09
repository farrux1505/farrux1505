const express = require('express');
const router = express.Router();
const axios = require('axios');
const configManager = require('../utils/configManager');

const MEDIAMTX_API_URL = process.env.MEDIAMTX_API_URL || 'http://localhost:9997';

// Get all active streams
router.get('/', async (req, res, next) => {
  try {
    const response = await axios.get(`${MEDIAMTX_API_URL}/v3/paths/list`);

    res.json({
      success: true,
      data: response.data.items || []
    });
  } catch (error) {
    next(error);
  }
});

// Get stream info
router.get('/:pathName', async (req, res, next) => {
  try {
    const response = await axios.get(`${MEDIAMTX_API_URL}/v3/paths/get/${req.params.pathName}`);

    res.json({
      success: true,
      data: response.data
    });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({
        success: false,
        error: 'Stream not found'
      });
    }
    next(error);
  }
});

// Get stream URLs for a camera
router.get('/:cameraId/urls', async (req, res, next) => {
  try {
    const camera = await configManager.getCamera(req.params.cameraId);
    if (!camera) {
      return res.status(404).json({
        success: false,
        error: 'Camera not found'
      });
    }

    const host = req.query.host || 'localhost';
    const urls = {
      rtsp: `rtsp://${host}:8554/${camera.id}`,
      hls: `http://${host}:8888/${camera.id}/index.m3u8`,
      webrtc: `http://${host}:8889/${camera.id}/whep`,
      rtmp: `rtmp://${host}:1935/${camera.id}`
    };

    res.json({
      success: true,
      cameraId: camera.id,
      cameraName: camera.name,
      urls
    });
  } catch (error) {
    next(error);
  }
});

// Kick a stream (force disconnect)
router.post('/:pathName/kick', async (req, res, next) => {
  try {
    await axios.post(`${MEDIAMTX_API_URL}/v3/paths/kick/${req.params.pathName}`);

    res.json({
      success: true,
      message: 'Stream kicked successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
