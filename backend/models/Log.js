const mongoose = require('mongoose');

const logSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['exam_start', 'exam_end', 'exam_pause', 'exam_resume', 'device_online', 'device_offline', 'network_interruption', 'command_sent', 'command_ack', 'alert_broadcast', 'system'],
            required: true,
        },
        hall: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Hall',
        },
        exam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Exam',
        },
        message: {
            type: String,
            required: true,
        },
        deviceResponse: {
            type: String,
            default: null,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
    { timestamps: true }
);

// Index for efficient querying
logSchema.index({ createdAt: -1 });
logSchema.index({ hall: 1, createdAt: -1 });
logSchema.index({ type: 1 });

module.exports = mongoose.model('Log', logSchema);
