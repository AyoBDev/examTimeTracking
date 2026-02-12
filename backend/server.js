require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const connectDB = require('./config/db');
const { connectMQTT, getClient } = require('./services/mqttService');
const { initWebSocket, broadcastDeviceStatus } = require('./services/websocketService');
const Hall = require('./models/Hall');
const Log = require('./models/Log');

const app = express();
const server = http.createServer(app);

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/halls', require('./routes/halls'));
app.use('/api/exams', require('./routes/exams'));
app.use('/api/logs', require('./routes/logs'));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize WebSocket
initWebSocket(server);

// Initialize MQTT and handle incoming messages
const mqttClient = connectMQTT();

if (mqttClient) {
    mqttClient.on('message', async (topic, message) => {
        try {
            const payload = JSON.parse(message.toString());

            // Handle device heartbeat: device/{device_id}/heartbeat
            if (topic.startsWith('device/') && topic.endsWith('/heartbeat')) {
                const deviceId = topic.split('/')[1];

                const hall = await Hall.findOne({ deviceId });
                if (hall) {
                    hall.status = 'online';
                    hall.lastHeartbeat = new Date();
                    hall.connectionLogs.push({
                        status: 'connected',
                        message: 'Heartbeat received',
                        timestamp: new Date(),
                    });

                    // Keep only the last 200 connection logs
                    if (hall.connectionLogs.length > 200) {
                        hall.connectionLogs = hall.connectionLogs.slice(-200);
                    }

                    await hall.save();
                    broadcastDeviceStatus(hall._id, deviceId, 'online');
                }
            }

            // Handle exam status: exam/{hall_id}/status
            if (topic.startsWith('exam/') && topic.endsWith('/status')) {
                const deviceId = topic.split('/')[1];

                await Log.create({
                    type: 'command_ack',
                    message: `Device ${deviceId} status: ${JSON.stringify(payload)}`,
                    deviceResponse: JSON.stringify(payload),
                });
            }
        } catch (error) {
            console.error('Error processing MQTT message:', error.message);
        }
    });
}

// Check for offline devices every 60 seconds
setInterval(async () => {
    try {
        const threshold = new Date(Date.now() - 120000); // 2 minutes
        const offlineHalls = await Hall.find({
            status: 'online',
            lastHeartbeat: { $lt: threshold },
        });

        for (const hall of offlineHalls) {
            hall.status = 'offline';
            hall.connectionLogs.push({
                status: 'timeout',
                message: 'Heartbeat timeout - device marked offline',
                timestamp: new Date(),
            });
            await hall.save();

            broadcastDeviceStatus(hall._id, hall.deviceId, 'offline');

            await Log.create({
                type: 'device_offline',
                hall: hall._id,
                message: `Device ${hall.deviceId} in ${hall.name} went offline (heartbeat timeout)`,
            });
        }
    } catch (error) {
        console.error('Error checking device status:', error.message);
    }
}, 60000);

// Serve frontend in production
const path = require('path');
const frontendBuildPath = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendBuildPath));

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Internal server error' });
});

// SPA catch-all — serve index.html for client-side routing
app.get('*', (req, res) => {
    res.sendFile(path.join(frontendBuildPath, 'index.html'));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 WebSocket available at ws://localhost:${PORT}/ws`);
});

module.exports = { app, server };
