class VideoWall {
    constructor() {
        this.cameras = [];
        this.players = new Map();
        this.currentLayout = '2x2';
        this.layouts = ['1x1', '2x2', '3x3', '4x4'];
        this.layoutIndex = 1; // Start with 2x2

        this.videoWall = document.getElementById('videoWall');
        this.statusElement = document.getElementById('status');
        this.streamCountElement = document.getElementById('streamCount');

        this.init();
        this.setupEventListeners();
    }

    async init() {
        try {
            this.updateStatus('Загрузка конфигурации...');
            await this.loadCameras();
            this.createVideoContainers();
            this.initializePlayers();
            this.updateStatus('Подключено');
        } catch (error) {
            console.error('Initialization error:', error);
            this.updateStatus('Ошибка инициализации');
        }
    }

    async loadCameras() {
        try {
            const response = await fetch('/api/cameras');
            if (!response.ok) throw new Error('Failed to fetch cameras');
            this.cameras = await response.json();
            this.streamCountElement.textContent = `Камер: ${this.cameras.length}`;
        } catch (error) {
            console.error('Error loading cameras:', error);
            throw error;
        }
    }

    createVideoContainers() {
        this.videoWall.innerHTML = '';

        this.cameras.forEach(camera => {
            const container = document.createElement('div');
            container.className = 'video-container';
            container.id = `container-${camera.id}`;

            container.innerHTML = `
                <div class="video-label">${camera.name}</div>
                <div class="video-status ${camera.status}" id="status-${camera.id}"></div>
                <canvas id="canvas-${camera.id}"></canvas>
                <div class="loading-overlay" id="loading-${camera.id}">
                    <div class="spinner"></div>
                    <span>Подключение...</span>
                </div>
            `;

            this.videoWall.appendChild(container);
        });
    }

    initializePlayers() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const hostname = window.location.hostname;

        this.cameras.forEach(camera => {
            try {
                const wsUrl = `${protocol}//${hostname}:${camera.wsPort}`;
                const canvas = document.getElementById(`canvas-${camera.id}`);
                const loadingOverlay = document.getElementById(`loading-${camera.id}`);
                const statusIndicator = document.getElementById(`status-${camera.id}`);

                console.log(`Connecting to ${camera.name} at ${wsUrl}`);

                const player = new JSMpeg.Player(wsUrl, {
                    canvas: canvas,
                    autoplay: true,
                    audio: false,
                    videoBufferSize: 512 * 1024,
                    onPlay: () => {
                        console.log(`${camera.name} started playing`);
                        if (loadingOverlay) loadingOverlay.style.display = 'none';
                        if (statusIndicator) {
                            statusIndicator.classList.remove('inactive');
                            statusIndicator.classList.add('active');
                        }
                    },
                    onStalled: () => {
                        console.warn(`${camera.name} stalled`);
                        if (statusIndicator) {
                            statusIndicator.classList.remove('active');
                            statusIndicator.classList.add('inactive');
                        }
                    }
                });

                this.players.set(camera.id, player);

                // Hide loading after 5 seconds if still showing
                setTimeout(() => {
                    if (loadingOverlay && loadingOverlay.style.display !== 'none') {
                        loadingOverlay.style.display = 'none';
                    }
                }, 5000);

            } catch (error) {
                console.error(`Error initializing player for ${camera.name}:`, error);
            }
        });
    }

    setupEventListeners() {
        // Layout toggle
        document.getElementById('layoutBtn').addEventListener('click', () => {
            this.cycleLayout();
        });

        // Fullscreen toggle
        document.getElementById('fullscreenBtn').addEventListener('click', () => {
            this.toggleFullscreen();
        });

        // Refresh
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refresh();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'f' || e.key === 'F') {
                this.toggleFullscreen();
            } else if (e.key === 'l' || e.key === 'L') {
                this.cycleLayout();
            } else if (e.key === 'r' || e.key === 'R') {
                this.refresh();
            } else if (e.key === 'Escape') {
                if (document.fullscreenElement) {
                    document.exitFullscreen();
                }
            }
        });
    }

    cycleLayout() {
        this.layoutIndex = (this.layoutIndex + 1) % this.layouts.length;
        this.currentLayout = this.layouts[this.layoutIndex];

        // Remove all layout classes
        this.layouts.forEach(layout => {
            this.videoWall.classList.remove(`layout-${layout}`);
        });

        // Add new layout class
        this.videoWall.classList.add(`layout-${this.currentLayout}`);

        // Update button text
        document.getElementById('layoutBtn').textContent = this.currentLayout;
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            document.body.classList.add('fullscreen');
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
                document.body.classList.remove('fullscreen');
            }
        }
    }

    async refresh() {
        this.updateStatus('Обновление...');

        // Stop all players
        this.players.forEach(player => {
            if (player && player.destroy) {
                player.destroy();
            }
        });
        this.players.clear();

        // Reload
        await this.init();
    }

    updateStatus(message) {
        this.statusElement.textContent = message;
    }
}

// Initialize the video wall when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing RTSP Video Wall...');
    window.videoWall = new VideoWall();
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        console.log('Page hidden, pausing streams...');
    } else {
        console.log('Page visible, resuming streams...');
    }
});
