const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const configManager = require('../utils/configManager');

const RECORDINGS_PATH = path.resolve(__dirname, process.env.RECORDINGS_PATH || '../../recordings');

// Get all recordings
router.get('/', async (req, res, next) => {
  try {
    const recordings = [];

    // Read recordings directory
    const cameras = await fs.readdir(RECORDINGS_PATH);

    for (const cameraId of cameras) {
      const cameraPath = path.join(RECORDINGS_PATH, cameraId);
      const stats = await fs.stat(cameraPath);

      if (stats.isDirectory()) {
        const files = await fs.readdir(cameraPath);

        for (const file of files) {
          if (file.endsWith('.mp4') || file.endsWith('.ts')) {
            const filePath = path.join(cameraPath, file);
            const fileStats = await fs.stat(filePath);

            recordings.push({
              cameraId,
              filename: file,
              path: `/recordings/${cameraId}/${file}`,
              size: fileStats.size,
              created: fileStats.birthtime,
              modified: fileStats.mtime
            });
          }
        }
      }
    }

    // Sort by creation date (newest first)
    recordings.sort((a, b) => b.created - a.created);

    res.json({
      success: true,
      count: recordings.length,
      data: recordings
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.json({
        success: true,
        count: 0,
        data: []
      });
    }
    next(error);
  }
});

// Get recordings for specific camera
router.get('/camera/:cameraId', async (req, res, next) => {
  try {
    const cameraPath = path.join(RECORDINGS_PATH, req.params.cameraId);
    const recordings = [];

    try {
      const files = await fs.readdir(cameraPath);

      for (const file of files) {
        if (file.endsWith('.mp4') || file.endsWith('.ts')) {
          const filePath = path.join(cameraPath, file);
          const stats = await fs.stat(filePath);

          recordings.push({
            cameraId: req.params.cameraId,
            filename: file,
            path: `/recordings/${req.params.cameraId}/${file}`,
            size: stats.size,
            created: stats.birthtime,
            modified: stats.mtime
          });
        }
      }
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }

    recordings.sort((a, b) => b.created - a.created);

    res.json({
      success: true,
      cameraId: req.params.cameraId,
      count: recordings.length,
      data: recordings
    });
  } catch (error) {
    next(error);
  }
});

// Delete recording
router.delete('/:cameraId/:filename', async (req, res, next) => {
  try {
    const filePath = path.join(RECORDINGS_PATH, req.params.cameraId, req.params.filename);

    // Security check - ensure file is within recordings directory
    const resolvedPath = path.resolve(filePath);
    if (!resolvedPath.startsWith(path.resolve(RECORDINGS_PATH))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    await fs.unlink(filePath);

    res.json({
      success: true,
      message: 'Recording deleted successfully'
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.status(404).json({
        success: false,
        error: 'Recording not found'
      });
    }
    next(error);
  }
});

// Get storage statistics
router.get('/stats', async (req, res, next) => {
  try {
    let totalSize = 0;
    let totalFiles = 0;
    const cameraStats = {};

    const cameras = await fs.readdir(RECORDINGS_PATH);

    for (const cameraId of cameras) {
      const cameraPath = path.join(RECORDINGS_PATH, cameraId);
      const stats = await fs.stat(cameraPath);

      if (stats.isDirectory()) {
        let cameraSize = 0;
        let cameraFiles = 0;

        const files = await fs.readdir(cameraPath);

        for (const file of files) {
          if (file.endsWith('.mp4') || file.endsWith('.ts')) {
            const filePath = path.join(cameraPath, file);
            const fileStats = await fs.stat(filePath);
            cameraSize += fileStats.size;
            cameraFiles++;
          }
        }

        cameraStats[cameraId] = {
          files: cameraFiles,
          size: cameraSize,
          sizeFormatted: formatBytes(cameraSize)
        };

        totalSize += cameraSize;
        totalFiles += cameraFiles;
      }
    }

    res.json({
      success: true,
      data: {
        total: {
          files: totalFiles,
          size: totalSize,
          sizeFormatted: formatBytes(totalSize)
        },
        cameras: cameraStats
      }
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.json({
        success: true,
        data: {
          total: { files: 0, size: 0, sizeFormatted: '0 B' },
          cameras: {}
        }
      });
    }
    next(error);
  }
});

// Helper function to format bytes
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

module.exports = router;
