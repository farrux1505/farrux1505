const fs = require('fs').promises;
const yaml = require('js-yaml');
const path = require('path');

class ConfigManager {
  constructor() {
    this.configPath = path.resolve(__dirname, process.env.MEDIAMTX_CONFIG_PATH || '../../config/mediamtx.yml');
    this.camerasDbPath = path.resolve(__dirname, process.env.CAMERAS_DB_PATH || '../../config/cameras.json');
  }

  async loadConfig() {
    try {
      const fileContents = await fs.readFile(this.configPath, 'utf8');
      return yaml.load(fileContents);
    } catch (error) {
      throw new Error(`Failed to load MediaMTX config: ${error.message}`);
    }
  }

  async saveConfig(config) {
    try {
      const yamlStr = yaml.dump(config, {
        indent: 2,
        lineWidth: -1,
        noRefs: true
      });
      await fs.writeFile(this.configPath, yamlStr, 'utf8');
      return true;
    } catch (error) {
      throw new Error(`Failed to save MediaMTX config: ${error.message}`);
    }
  }

  async loadCamerasDb() {
    try {
      const fileContents = await fs.readFile(this.camerasDbPath, 'utf8');
      return JSON.parse(fileContents);
    } catch (error) {
      // If file doesn't exist, return empty structure
      if (error.code === 'ENOENT') {
        return { cameras: [], groups: [] };
      }
      throw new Error(`Failed to load cameras database: ${error.message}`);
    }
  }

  async saveCamerasDb(data) {
    try {
      await fs.writeFile(this.camerasDbPath, JSON.stringify(data, null, 2), 'utf8');
      return true;
    } catch (error) {
      throw new Error(`Failed to save cameras database: ${error.message}`);
    }
  }

  async addCamera(camera) {
    const config = await this.loadConfig();
    const camerasDb = await this.loadCamerasDb();

    // Create camera path configuration
    const pathConfig = {
      source: camera.rtspUrl,
      sourceProtocol: camera.rtspTransport || 'tcp',
      sourceOnDemand: camera.sourceOnDemand !== false,
      sourceOnDemandStartTimeout: '10s',
      sourceOnDemandCloseAfter: '10s',
      record: camera.record !== false,
      recordPath: `/recordings/${camera.id}/%Y-%m-%d_%H-%M-%S-%f`,
      recordFormat: 'fmp4',
      recordPartDuration: camera.recordPartDuration || '1h',
      recordSegmentDuration: camera.recordSegmentDuration || '1h',
      recordDeleteAfter: camera.recordDeleteAfter || '168h',
      runOnReady: `echo "Camera ${camera.id} is ready"`,
      runOnDemand: `echo "Camera ${camera.id} stream requested"`,
      runOnUnDemand: `echo "Camera ${camera.id} stream stopped"`
    };

    // Add to MediaMTX config
    if (!config.paths) {
      config.paths = {};
    }
    config.paths[camera.id] = pathConfig;

    // Add to cameras database
    if (!camerasDb.cameras) {
      camerasDb.cameras = [];
    }
    camerasDb.cameras.push({
      id: camera.id,
      name: camera.name,
      ip: camera.ip,
      rtspUrl: camera.rtspUrl,
      username: camera.username,
      group: camera.group || 'default',
      rtspTransport: camera.rtspTransport || 'tcp',
      record: camera.record !== false,
      sourceOnDemand: camera.sourceOnDemand !== false,
      createdAt: new Date().toISOString()
    });

    await this.saveConfig(config);
    await this.saveCamerasDb(camerasDb);

    return camera;
  }

  async removeCamera(cameraId) {
    const config = await this.loadConfig();
    const camerasDb = await this.loadCamerasDb();

    // Remove from MediaMTX config
    if (config.paths && config.paths[cameraId]) {
      delete config.paths[cameraId];
    }

    // Remove from cameras database
    if (camerasDb.cameras) {
      camerasDb.cameras = camerasDb.cameras.filter(cam => cam.id !== cameraId);
    }

    await this.saveConfig(config);
    await this.saveCamerasDb(camerasDb);

    return true;
  }

  async updateCamera(cameraId, updates) {
    const config = await this.loadConfig();
    const camerasDb = await this.loadCamerasDb();

    // Update MediaMTX config
    if (config.paths && config.paths[cameraId]) {
      const pathConfig = config.paths[cameraId];

      if (updates.rtspUrl) pathConfig.source = updates.rtspUrl;
      if (updates.rtspTransport) pathConfig.sourceProtocol = updates.rtspTransport;
      if (updates.record !== undefined) pathConfig.record = updates.record;
      if (updates.sourceOnDemand !== undefined) pathConfig.sourceOnDemand = updates.sourceOnDemand;
      if (updates.recordPartDuration) pathConfig.recordPartDuration = updates.recordPartDuration;
    }

    // Update cameras database
    if (camerasDb.cameras) {
      const cameraIndex = camerasDb.cameras.findIndex(cam => cam.id === cameraId);
      if (cameraIndex !== -1) {
        camerasDb.cameras[cameraIndex] = {
          ...camerasDb.cameras[cameraIndex],
          ...updates,
          updatedAt: new Date().toISOString()
        };
      }
    }

    await this.saveConfig(config);
    await this.saveCamerasDb(camerasDb);

    return camerasDb.cameras.find(cam => cam.id === cameraId);
  }

  async getAllCameras() {
    const camerasDb = await this.loadCamerasDb();
    return camerasDb.cameras || [];
  }

  async getCamera(cameraId) {
    const camerasDb = await this.loadCamerasDb();
    return camerasDb.cameras?.find(cam => cam.id === cameraId) || null;
  }
}

module.exports = new ConfigManager();
