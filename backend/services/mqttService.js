const mqtt = require('mqtt');

let client = null;

const connectMQTT = () => {
    const brokerUrl = process.env.MQTT_BROKER_URL;

    // Skip MQTT if no broker URL is configured
    if (!brokerUrl) {
        console.log('ℹ️  MQTT_BROKER_URL not set — MQTT disabled (IoT commands will be logged only)');
        return null;
    }

    const options = {
        reconnectPeriod: 5000,  // Retry every 5 seconds instead of every 1 second
        connectTimeout: 10000,
    };
    if (process.env.MQTT_USERNAME) {
        options.username = process.env.MQTT_USERNAME;
        options.password = process.env.MQTT_PASSWORD;
    }

    try {
        client = mqtt.connect(brokerUrl, options);

        client.on('connect', () => {
            console.log('✅ MQTT Connected to broker');

            // Subscribe to device status and heartbeat topics
            client.subscribe('exam/+/status', (err) => {
                if (!err) console.log('📡 Subscribed to exam/+/status');
            });
            client.subscribe('device/+/heartbeat', (err) => {
                if (!err) console.log('📡 Subscribed to device/+/heartbeat');
            });
        });

        client.on('error', (err) => {
            console.error('❌ MQTT Connection Error:', err.message);
            // Stop reconnecting after persistent failures
            if (client) {
                client.end(true);
                client = null;
                console.log('⚠️  MQTT disabled due to connection errors. Set a valid MQTT_BROKER_URL to enable.');
            }
        });

        client.on('offline', () => {
            console.warn('⚠️  MQTT Client offline');
        });
    } catch (error) {
        console.error('❌ MQTT initialization failed:', error.message);
    }

    return client;
};

// Publish command to a specific hall
const publishCommand = (hallId, command) => {
    if (!client || !client.connected) {
        console.warn('⚠️  MQTT client not connected, command not sent');
        return false;
    }

    const topic = `exam/${hallId}/command`;
    const payload = JSON.stringify(command);

    client.publish(topic, payload, { qos: 1 }, (err) => {
        if (err) {
            console.error(`❌ Failed to publish to ${topic}:`, err);
        } else {
            console.log(`📤 Published to ${topic}:`, payload);
        }
    });

    return true;
};

// Broadcast command to all halls
const broadcastCommand = (hallIds, command) => {
    let results = [];
    for (const hallId of hallIds) {
        results.push({ hallId, sent: publishCommand(hallId, command) });
    }
    return results;
};

const getClient = () => client;

module.exports = { connectMQTT, publishCommand, broadcastCommand, getClient };
