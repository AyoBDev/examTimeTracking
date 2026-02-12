const mongoose = require('mongoose');

const connectionLogSchema = new mongoose.Schema({
    status: {
        type: String,
        enum: ['connected', 'disconnected', 'timeout', 'error'],
        required: true,
    },
    message: { type: String },
    timestamp: { type: Date, default: Date.now },
});

const hallSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Hall name is required'],
            unique: true,
            trim: true,
        },
        location: {
            type: String,
            trim: true,
            default: '',
        },
        capacity: {
            type: Number,
            default: 0,
        },
        deviceId: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ['online', 'offline'],
            default: 'offline',
        },
        lastHeartbeat: {
            type: Date,
            default: null,
        },
        connectionLogs: [connectionLogSchema],
    },
    { timestamps: true }
);

module.exports = mongoose.model('Hall', hallSchema);
