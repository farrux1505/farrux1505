// API Client
class API {
    constructor(baseURL) {
        this.baseURL = baseURL;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error?.message || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Cameras
    async getCameras() {
        return this.request('/cameras');
    }

    async getCamera(id) {
        return this.request(`/cameras/${id}`);
    }

    async addCamera(camera) {
        return this.request('/cameras', {
            method: 'POST',
            body: JSON.stringify(camera)
        });
    }

    async updateCamera(id, updates) {
        return this.request(`/cameras/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async deleteCamera(id) {
        return this.request(`/cameras/${id}`, {
            method: 'DELETE'
        });
    }

    async testCamera(id) {
        return this.request(`/cameras/${id}/test`, {
            method: 'POST'
        });
    }

    // Streams
    async getStreams() {
        return this.request('/streams');
    }

    async getStream(pathName) {
        return this.request(`/streams/${pathName}`);
    }

    async getStreamUrls(cameraId) {
        return this.request(`/streams/${cameraId}/urls?host=${window.location.hostname}`);
    }

    // Recordings
    async getRecordings() {
        return this.request('/recordings');
    }

    async getCameraRecordings(cameraId) {
        return this.request(`/recordings/camera/${cameraId}`);
    }

    async deleteRecording(cameraId, filename) {
        return this.request(`/recordings/${cameraId}/${filename}`, {
            method: 'DELETE'
        });
    }

    async getRecordingStats() {
        return this.request('/recordings/stats');
    }

    // Health
    async getHealth() {
        return this.request('/health');
    }
}

// Create global API instance
window.api = new API(API_CONFIG.baseURL);

// Status checker
async function updateSystemStatus() {
    const statusDot = document.getElementById('status-indicator');
    const statusText = document.getElementById('status-text');

    try {
        const health = await api.getHealth();

        if (health.status === 'ok') {
            statusDot.classList.add('online');
            statusText.textContent = 'Система работает';
        } else {
            statusDot.classList.remove('online');
            statusText.textContent = 'Проблемы с подключением';
        }
    } catch (error) {
        statusDot.classList.remove('online');
        statusText.textContent = 'Нет подключения';
    }
}

// Check status on page load and every 10 seconds
if (document.getElementById('status-indicator')) {
    updateSystemStatus();
    setInterval(updateSystemStatus, 10000);
}
