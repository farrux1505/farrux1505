const express = require('express');
const path = require('path');
const cors = require('cors');
const Stream = require('node-rtsp-stream');
const fs = require('fs');

const app = express();

// Load configuration
const config = JSON.parse(fs.readFileSync('config.json', 'utf8'));

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Store active streams
const activeStreams = new Map();

// Initialize RTSP streams
function initializeStreams() {
  config.cameras.forEach(camera => {
    try {
      console.log(`Initializing stream for ${camera.name} (${camera.id})`);

      const stream = new Stream({
        name: camera.id,
        streamUrl: camera.rtspUrl,
        wsPort: camera.wsPort,
        ffmpegOptions: {
          '-stats': '',
          '-r': 30,
          '-q:v': 3,
          '-f': 'mpegts',
          '-codec:v': 'mpeg1video',
          '-s': '640x480',
          '-b:v': '1000k',
          '-bf': 0
        }
      });

      activeStreams.set(camera.id, {
        stream,
        camera,
        wsPort: camera.wsPort
      });

      console.log(`✓ Stream ${camera.name} initialized on WS port ${camera.wsPort}`);
    } catch (error) {
      console.error(`✗ Failed to initialize stream ${camera.name}:`, error.message);
    }
  });
}

// API Routes
app.get('/api/cameras', (req, res) => {
  const cameras = config.cameras.map(camera => ({
    id: camera.id,
    name: camera.name,
    wsPort: camera.wsPort,
    status: activeStreams.has(camera.id) ? 'active' : 'inactive'
  }));
  res.json(cameras);
});

app.get('/api/config', (req, res) => {
  res.json({
    server: config.server,
    cameras: config.cameras.map(c => ({
      id: c.id,
      name: c.name,
      wsPort: c.wsPort
    }))
  });
});

// Restart specific stream
app.post('/api/stream/:id/restart', (req, res) => {
  const { id } = req.params;
  const streamData = activeStreams.get(id);

  if (!streamData) {
    return res.status(404).json({ error: 'Stream not found' });
  }

  try {
    // Stop existing stream
    if (streamData.stream && streamData.stream.stop) {
      streamData.stream.stop();
    }
    activeStreams.delete(id);

    // Restart stream
    setTimeout(() => {
      const camera = config.cameras.find(c => c.id === id);
      if (camera) {
        const newStream = new Stream({
          name: camera.id,
          streamUrl: camera.rtspUrl,
          wsPort: camera.wsPort,
          ffmpegOptions: {
            '-stats': '',
            '-r': 30,
            '-q:v': 3,
            '-f': 'mpegts',
            '-codec:v': 'mpeg1video',
            '-s': '640x480',
            '-b:v': '1000k',
            '-bf': 0
          }
        });

        activeStreams.set(camera.id, {
          stream: newStream,
          camera,
          wsPort: camera.wsPort
        });

        res.json({ message: `Stream ${camera.name} restarted successfully` });
      }
    }, 1000);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    activeStreams: activeStreams.size,
    totalCameras: config.cameras.length
  });
});

// Start server
const PORT = config.server.port || 3000;
const HOST = config.server.host || '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`\n========================================`);
  console.log(`RTSP Video Wall Server`);
  console.log(`========================================`);
  console.log(`Server running at http://${HOST}:${PORT}`);
  console.log(`\nInitializing ${config.cameras.length} camera stream(s)...\n`);

  initializeStreams();

  console.log(`\n========================================`);
  console.log(`Ready! Open http://localhost:${PORT} in browser`);
  console.log(`========================================\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  activeStreams.forEach((streamData, id) => {
    console.log(`Stopping stream ${id}...`);
    if (streamData.stream && streamData.stream.stop) {
      streamData.stream.stop();
    }
  });
  process.exit(0);
});
