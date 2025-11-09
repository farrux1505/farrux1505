// Recordings Management
let recordings = [];
let stats = null;

async function loadRecordings() {
    try {
        const [recordingsResponse, statsResponse] = await Promise.all([
            api.getRecordings(),
            api.getRecordingStats()
        ]);

        recordings = recordingsResponse.data || [];
        stats = statsResponse.data;

        updateStats();
        renderRecordingsTable();
        populateCameraFilter();
    } catch (error) {
        console.error('Failed to load recordings:', error);
        showError('Не удалось загрузить записи');
    }
}

function updateStats() {
    if (!stats) return;

    document.getElementById('total-files').textContent = stats.total.files || 0;
    document.getElementById('total-size').textContent = stats.total.sizeFormatted || '0 B';
}

function populateCameraFilter() {
    const cameraFilter = document.getElementById('camera-filter');
    const cameras = [...new Set(recordings.map(r => r.cameraId))];

    cameraFilter.innerHTML = '<option value="">Все камеры</option>';
    cameras.forEach(cameraId => {
        const option = document.createElement('option');
        option.value = cameraId;
        option.textContent = cameraId;
        cameraFilter.appendChild(option);
    });
}

function renderRecordingsTable() {
    const tbody = document.getElementById('recordings-tbody');
    const filter = document.getElementById('camera-filter').value;

    let filteredRecordings = recordings;
    if (filter) {
        filteredRecordings = recordings.filter(r => r.cameraId === filter);
    }

    if (filteredRecordings.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 2rem;">
                    <p>Записи не найдены</p>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filteredRecordings.map(recording => `
        <tr>
            <td><code>${recording.cameraId}</code></td>
            <td><code>${recording.filename}</code></td>
            <td>${formatBytes(recording.size)}</td>
            <td>${formatDate(recording.created)}</td>
            <td>
                <button onclick="playRecording('${recording.path}', '${recording.cameraId}', '${recording.filename}')" class="btn btn-sm btn-primary">
                    Воспроизвести
                </button>
                <button onclick="downloadRecording('${recording.path}')" class="btn btn-sm btn-secondary">
                    Скачать
                </button>
                <button onclick="deleteRecording('${recording.cameraId}', '${recording.filename}')" class="btn btn-sm btn-danger">
                    Удалить
                </button>
            </td>
        </tr>
    `).join('');
}

function playRecording(path, cameraId, filename) {
    const modal = document.getElementById('video-player-modal');
    const player = document.getElementById('recording-player');
    const title = document.getElementById('player-title');

    title.textContent = `${cameraId} - ${filename}`;
    player.src = `http://${window.location.hostname}:3000${path}`;
    player.load();

    modal.classList.add('active');
}

function closeVideoPlayer() {
    const modal = document.getElementById('video-player-modal');
    const player = document.getElementById('recording-player');

    player.pause();
    player.src = '';

    modal.classList.remove('active');
}

function downloadRecording(path) {
    const url = `http://${window.location.hostname}:3000${path}`;
    window.open(url, '_blank');
}

async function deleteRecording(cameraId, filename) {
    if (!confirm(`Удалить запись ${filename}?`)) {
        return;
    }

    try {
        await api.deleteRecording(cameraId, filename);
        alert('Запись успешно удалена');
        loadRecordings();
    } catch (error) {
        alert(`Ошибка при удалении записи: ${error.message}`);
    }
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU');
}

function showError(message) {
    alert(message);
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadRecordings();

    document.getElementById('refresh-btn').addEventListener('click', loadRecordings);
    document.getElementById('camera-filter').addEventListener('change', renderRecordingsTable);

    // Close modal on background click
    document.getElementById('video-player-modal').addEventListener('click', (e) => {
        if (e.target.id === 'video-player-modal') {
            closeVideoPlayer();
        }
    });
});
