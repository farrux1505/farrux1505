// Camera Management
let cameras = [];

async function loadCameras() {
    try {
        const response = await api.getCameras();
        cameras = response.data || [];
        renderCamerasTable();
    } catch (error) {
        console.error('Failed to load cameras:', error);
        showError('Не удалось загрузить камеры');
    }
}

function renderCamerasTable() {
    const tbody = document.getElementById('cameras-tbody');

    if (cameras.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 2rem;">
                    <p>Камеры не найдены. Добавьте новую камеру для начала работы.</p>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = cameras.map(camera => `
        <tr>
            <td><code>${camera.id}</code></td>
            <td>${camera.name}</td>
            <td>${camera.ip || 'N/A'}</td>
            <td><span class="badge">${camera.group || 'default'}</span></td>
            <td>${camera.record ? '✓ Включена' : '✗ Выключена'}</td>
            <td><span id="status-${camera.id}">Проверка...</span></td>
            <td>
                <button onclick="testCamera('${camera.id}')" class="btn btn-sm btn-secondary" title="Проверить подключение">
                    Тест
                </button>
                <button onclick="deleteCamera('${camera.id}')" class="btn btn-sm btn-danger" title="Удалить">
                    Удалить
                </button>
            </td>
        </tr>
    `).join('');

    // Check status for each camera
    cameras.forEach(camera => {
        checkCameraStatus(camera.id);
    });
}

async function checkCameraStatus(cameraId) {
    const statusEl = document.getElementById(`status-${cameraId}`);
    if (!statusEl) return;

    try {
        const result = await api.testCamera(cameraId);
        if (result.connected) {
            statusEl.innerHTML = '<span style="color: var(--success-color)">✓ Подключена</span>';
        } else {
            statusEl.innerHTML = '<span style="color: var(--warning-color)">○ Не активна</span>';
        }
    } catch (error) {
        statusEl.innerHTML = '<span style="color: var(--danger-color)">✗ Ошибка</span>';
    }
}

async function testCamera(cameraId) {
    const statusEl = document.getElementById(`status-${cameraId}`);
    statusEl.textContent = 'Проверка...';

    try {
        const result = await api.testCamera(cameraId);

        if (result.connected) {
            alert(`Камера ${cameraId} успешно подключена!`);
            statusEl.innerHTML = '<span style="color: var(--success-color)">✓ Подключена</span>';
        } else {
            alert(`Камера ${cameraId} не активна. ${result.message || ''}`);
            statusEl.innerHTML = '<span style="color: var(--warning-color)">○ Не активна</span>';
        }
    } catch (error) {
        alert(`Ошибка при проверке камеры: ${error.message}`);
        statusEl.innerHTML = '<span style="color: var(--danger-color)">✗ Ошибка</span>';
    }
}

async function deleteCamera(cameraId) {
    if (!confirm(`Вы уверены, что хотите удалить камеру ${cameraId}?`)) {
        return;
    }

    try {
        await api.deleteCamera(cameraId);
        alert('Камера успешно удалена');
        loadCameras();
    } catch (error) {
        alert(`Ошибка при удалении камеры: ${error.message}`);
    }
}

// Modal functions
function openAddCameraModal() {
    document.getElementById('add-camera-modal').classList.add('active');
}

function closeAddCameraModal() {
    document.getElementById('add-camera-modal').classList.remove('active');
    document.getElementById('add-camera-form').reset();
}

// Add camera form
document.addEventListener('DOMContentLoaded', () => {
    // Load cameras
    loadCameras();

    // Add camera button
    document.getElementById('add-camera-btn').addEventListener('click', openAddCameraModal);

    // Add camera form submit
    document.getElementById('add-camera-form').addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(e.target);
        const camera = {
            id: formData.get('id'),
            name: formData.get('name'),
            ip: formData.get('ip'),
            port: formData.get('port') || 554,
            rtspPath: formData.get('rtspPath') || '/stream1',
            username: formData.get('username'),
            password: formData.get('password'),
            group: formData.get('group') || 'default',
            record: formData.get('record') === 'on',
            sourceOnDemand: formData.get('sourceOnDemand') === 'on',
            rtspTransport: 'tcp'
        };

        try {
            await api.addCamera(camera);
            alert('Камера успешно добавлена!');
            closeAddCameraModal();
            loadCameras();
        } catch (error) {
            alert(`Ошибка при добавлении камеры: ${error.message}`);
        }
    });

    // Close modal on background click
    document.getElementById('add-camera-modal').addEventListener('click', (e) => {
        if (e.target.id === 'add-camera-modal') {
            closeAddCameraModal();
        }
    });
});

function showError(message) {
    alert(message);
}
