const mongoose = require('mongoose');

const examSchema = new mongoose.Schema(
    {
        courseName: {
            type: String,
            required: [true, 'Course name is required'],
            trim: true,
        },
        courseCode: {
            type: String,
            trim: true,
            default: '',
        },
        duration: {
            type: Number, // in minutes
            required: [true, 'Exam duration is required'],
            min: 1,
            max: 600,
        },
        hall: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Hall',
            required: [true, 'Exam hall is required'],
        },
        scheduledStart: {
            type: Date,
            required: [true, 'Start time is required'],
        },
        status: {
            type: String,
            enum: ['scheduled', 'running', 'paused', 'completed', 'cancelled'],
            default: 'scheduled',
        },
        actualStart: {
            type: Date,
            default: null,
        },
        actualEnd: {
            type: Date,
            default: null,
        },
        pausedAt: {
            type: Date,
            default: null,
        },
        remainingTime: {
            type: Number, // in seconds
            default: null,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Exam', examSchema);
