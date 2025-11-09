const fs = require('fs').promises;
const path = require('path');
const cron = require('node-cron');

class CleanupService {
  constructor() {
    this.recordingsPath = path.resolve(__dirname, process.env.RECORDINGS_PATH || '../../recordings');
    this.retentionDays = parseInt(process.env.RECORDINGS_RETENTION_DAYS || '7');
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) {
      console.log('Cleanup service is already running');
      return;
    }

    console.log(`Starting cleanup service (retention: ${this.retentionDays} days)`);

    // Run cleanup every day at 2 AM
    cron.schedule('0 2 * * *', async () => {
      await this.cleanup();
    });

    // Also run cleanup on startup
    this.cleanup();

    this.isRunning = true;
  }

  async cleanup() {
    try {
      console.log('Starting recording cleanup...');

      const now = Date.now();
      const retentionMs = this.retentionDays * 24 * 60 * 60 * 1000;
      let deletedCount = 0;
      let deletedSize = 0;

      // Read all camera directories
      const cameras = await fs.readdir(this.recordingsPath);

      for (const cameraId of cameras) {
        const cameraPath = path.join(this.recordingsPath, cameraId);
        const stats = await fs.stat(cameraPath);

        if (stats.isDirectory()) {
          const files = await fs.readdir(cameraPath);

          for (const file of files) {
            if (file.endsWith('.mp4') || file.endsWith('.ts')) {
              const filePath = path.join(cameraPath, file);
              const fileStats = await fs.stat(filePath);

              // Check if file is older than retention period
              const fileAge = now - fileStats.mtimeMs;

              if (fileAge > retentionMs) {
                try {
                  await fs.unlink(filePath);
                  deletedCount++;
                  deletedSize += fileStats.size;
                  console.log(`Deleted old recording: ${cameraId}/${file}`);
                } catch (error) {
                  console.error(`Failed to delete ${filePath}:`, error.message);
                }
              }
            }
          }

          // Remove empty camera directories
          const remainingFiles = await fs.readdir(cameraPath);
          if (remainingFiles.length === 0) {
            await fs.rmdir(cameraPath);
            console.log(`Removed empty directory: ${cameraId}`);
          }
        }
      }

      console.log(`Cleanup completed: ${deletedCount} files deleted (${this.formatBytes(deletedSize)})`);

      return {
        deletedCount,
        deletedSize,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('Recordings directory does not exist yet');
        return { deletedCount: 0, deletedSize: 0 };
      }
      console.error('Cleanup error:', error);
      throw error;
    }
  }

  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }
}

module.exports = new CleanupService();
