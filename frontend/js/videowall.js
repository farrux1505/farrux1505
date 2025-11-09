// Video Wall Controller
class VideoWall {
    constructor() {
        this.cameras = [];
        this.grid = document.getElementById('video-grid');
        this.loading = document.getElementById('loading');
        this.noCameras = document.getElementById('no-cameras');
        this.layoutSelect = document.getElementById('grid-layout');
        this.fullscreenBtn = document.getElementById('fullscreen-btn');
        this.refreshBtn = document.getElementById('refresh-btn');

        this.init();
    }

    async init() {
        // Event listeners
        this.layoutSelect.addEventListener('change', () => this.changeLayout());
        this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.refreshBtn.addEventListener('click', () => this.loadCameras());

        // Load cameras
        await this.loadCameras();
    }

    async loadCameras() {
        try {
            this.showLoading(true);

            const response = await api.getCameras();
            this.cameras = response.data || [];

            if (this.cameras.length === 0) {
                this.showNoCameras();
            } else {
                this.renderGrid();
            }
        } catch (error) {
            console.error('Failed to load cameras:', error);
            this.showError('Не удалось загрузить камеры');
        } finally {
            this.showLoading(false);
        }
    }

    renderGrid() {
        this.grid.innerHTML = '';
        this.noCameras.style.display = 'none';
        this.grid.style.display = 'grid';

        const layout = this.layoutSelect.value;
        const maxCells = this.getMaxCells(layout);

        // Render cameras
        const camerasToShow = this.cameras.slice(0, maxCells);

        camerasToShow.forEach((camera, index) => {
            const cell = this.createVideoCell(camera, index);
            this.grid.appendChild(cell);
        });

        // Fill empty cells
        const emptyCells = maxCells - camerasToShow.length;
        for (let i = 0; i < emptyCells; i++) {
            const emptyCell = this.createEmptyCell();
            this.grid.appendChild(emptyCell);
        }
    }

    createVideoCell(camera, index) {
        const cell = document.createElement('div');
        cell.className = 'video-cell';
        cell.dataset.cameraId = camera.id;

        // Create video element for HLS
        const video = document.createElement('video');
        video.autoplay = true;
        video.muted = true;
        video.playsInline = true;
        video.controls = false;

        // HLS source
        const hlsUrl = `${API_CONFIG.mediamtx.hls}/${camera.id}/index.m3u8`;

        // Try to load HLS with native support or hls.js
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
            // Native HLS support (Safari)
            video.src = hlsUrl;
        } else if (typeof Hls !== 'undefined' && Hls.isSupported()) {
            // Use hls.js for other browsers
            const hls = new Hls({
                enableWorker: true,
                lowLatencyMode: true,
                backBufferLength: 90
            });
            hls.loadSource(hlsUrl);
            hls.attachMedia(video);
            hls.on(Hls.Events.ERROR, (event, data) => {
                if (data.fatal) {
                    console.error('HLS error:', data);
                    this.showVideoError(cell, camera.name);
                }
            });
        } else {
            // Fallback to poster/placeholder
            this.showVideoError(cell, camera.name);
            return cell;
        }

        // Overlay
        const overlay = document.createElement('div');
        overlay.className = 'video-overlay';
        overlay.innerHTML = `
            <div class="video-title">${camera.name}</div>
            <div class="video-status">${camera.id} • ${camera.ip || 'Unknown IP'}</div>
        `;

        cell.appendChild(video);
        cell.appendChild(overlay);

        // Click to focus/expand
        cell.addEventListener('click', () => {
            this.focusCamera(camera);
        });

        return cell;
    }

    createEmptyCell() {
        const cell = document.createElement('div');
        cell.className = 'video-cell';
        cell.innerHTML = `
            <div class="video-placeholder">
                <svg width="48" height="48" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M0 5a2 2 0 0 1 2-2h7.5a2 2 0 0 1 1.983 1.738l3.11-1.382A1 1 0 0 1 16 4.269v7.462a1 1 0 0 1-1.406.913l-3.111-1.382A2 2 0 0 1 9.5 13H2a2 2 0 0 1-2-2V5z"/>
                </svg>
                <p>Нет камеры</p>
            </div>
        `;
        return cell;
    }

    showVideoError(cell, cameraName) {
        cell.innerHTML = `
            <div class="video-placeholder">
                <svg width="48" height="48" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
                </svg>
                <p>${cameraName}</p>
                <small>Ошибка загрузки потока</small>
            </div>
        `;
    }

    changeLayout() {
        const layout = this.layoutSelect.value;
        this.grid.className = `video-grid grid-${layout}`;
        this.renderGrid();
    }

    getMaxCells(layout) {
        const map = {
            '1x1': 1,
            '2x2': 4,
            '3x3': 9,
            '4x4': 16
        };
        return map[layout] || 4;
    }

    toggleFullscreen() {
        const container = document.querySelector('.container');

        if (!document.fullscreenElement) {
            container.classList.add('fullscreen-active');
            container.requestFullscreen().catch(err => {
                console.error('Fullscreen error:', err);
            });
        } else {
            container.classList.remove('fullscreen-active');
            document.exitFullscreen();
        }
    }

    focusCamera(camera) {
        // TODO: Implement camera focus/expansion
        console.log('Focus camera:', camera);
    }

    showLoading(show) {
        this.loading.style.display = show ? 'flex' : 'none';
        if (!show) {
            this.grid.style.display = this.cameras.length > 0 ? 'grid' : 'none';
        }
    }

    showNoCameras() {
        this.grid.style.display = 'none';
        this.noCameras.style.display = 'flex';
    }

    showError(message) {
        alert(message);
    }
}

// Initialize video wall when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.videoWall = new VideoWall();
});
