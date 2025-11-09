// API Configuration
const API_CONFIG = {
    baseURL: 'http://localhost:3000/api',
    mediamtx: {
        rtsp: 'rtsp://localhost:8554',
        hls: 'http://localhost:8888',
        webrtc: 'http://localhost:8889'
    }
};

// Get hostname from URL (for production use)
if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    API_CONFIG.baseURL = `http://${window.location.hostname}:3000/api`;
    API_CONFIG.mediamtx.hls = `http://${window.location.hostname}:8888`;
    API_CONFIG.mediamtx.webrtc = `http://${window.location.hostname}:8889`;
    API_CONFIG.mediamtx.rtsp = `rtsp://${window.location.hostname}:8554`;
}

// Export for use in other scripts
window.API_CONFIG = API_CONFIG;
