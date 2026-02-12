const WebSocket = require('ws');

let wss = null;

const initWebSocket = (server) => {
    wss = new WebSocket.Server({ server, path: '/ws' });

    wss.on('connection', (ws) => {
        console.log('🔌 WebSocket client connected');

        ws.isAlive = true;
        ws.on('pong', () => {
            ws.isAlive = true;
        });

        ws.on('close', () => {
            console.log('🔌 WebSocket client disconnected');
        });

        ws.on('error', (err) => {
            console.error('WebSocket error:', err.message);
        });

        // Send initial connection confirmation
        ws.send(JSON.stringify({ type: 'connection', message: 'Connected to exam system' }));
    });

    // Heartbeat to detect stale connections
    const interval = setInterval(() => {
        wss.clients.forEach((ws) => {
            if (ws.isAlive === false) return ws.terminate();
            ws.isAlive = false;
            ws.ping();
        });
    }, 30000);

    wss.on('close', () => {
        clearInterval(interval);
    });

    console.log('✅ WebSocket server initialized');
    return wss;
};

// Broadcast message to all connected clients
const broadcast = (data) => {
    if (!wss) return;

    const message = JSON.stringify(data);
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
};

// Send exam timer update
const broadcastTimerUpdate = (hallId, examId, remainingSeconds, status) => {
    broadcast({
        type: 'timer_update',
        hallId,
        examId,
        remainingSeconds,
        status,
        timestamp: new Date().toISOString(),
    });
};

// Send device status update
const broadcastDeviceStatus = (hallId, deviceId, status) => {
    broadcast({
        type: 'device_status',
        hallId,
        deviceId,
        status,
        timestamp: new Date().toISOString(),
    });
};

// Send exam state change
const broadcastExamUpdate = (exam) => {
    broadcast({
        type: 'exam_update',
        exam,
        timestamp: new Date().toISOString(),
    });
};

// Send hall update
const broadcastHallUpdate = (hall) => {
    broadcast({
        type: 'hall_update',
        hall,
        timestamp: new Date().toISOString(),
    });
};

const getWSS = () => wss;

module.exports = {
    initWebSocket,
    broadcast,
    broadcastTimerUpdate,
    broadcastDeviceStatus,
    broadcastExamUpdate,
    broadcastHallUpdate,
    getWSS,
};
