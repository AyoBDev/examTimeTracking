const express = require('express');
const Log = require('../models/Log');
const Exam = require('../models/Exam');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/logs
// @desc    Get logs with filters
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const { hall, type, from, to, course, page = 1, limit = 50 } = req.query;
        const query = {};

        if (hall) query.hall = hall;
        if (type) query.type = type;
        if (from || to) {
            query.createdAt = {};
            if (from) query.createdAt.$gte = new Date(from);
            if (to) query.createdAt.$lte = new Date(to);
        }

        // Filter by course name through exam reference
        if (course) {
            const exams = await Exam.find({
                courseName: { $regex: course, $options: 'i' },
            }).select('_id');
            query.exam = { $in: exams.map((e) => e._id) };
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const total = await Log.countDocuments(query);

        const logs = await Log.find(query)
            .populate('hall', 'name')
            .populate('exam', 'courseName courseCode')
            .populate('user', 'username')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        res.json({
            success: true,
            count: logs.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            data: logs,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/logs/export
// @desc    Export logs as CSV
// @access  Private
router.get('/export', protect, async (req, res) => {
    try {
        const { hall, type, from, to, course } = req.query;
        const query = {};

        if (hall) query.hall = hall;
        if (type) query.type = type;
        if (from || to) {
            query.createdAt = {};
            if (from) query.createdAt.$gte = new Date(from);
            if (to) query.createdAt.$lte = new Date(to);
        }
        if (course) {
            const exams = await Exam.find({
                courseName: { $regex: course, $options: 'i' },
            }).select('_id');
            query.exam = { $in: exams.map((e) => e._id) };
        }

        const logs = await Log.find(query)
            .populate('hall', 'name')
            .populate('exam', 'courseName courseCode duration')
            .populate('user', 'username')
            .sort({ createdAt: -1 });

        // Build CSV
        const headers = ['Date', 'Time', 'Type', 'Hall', 'Course', 'Message', 'Device Response', 'User'];
        const rows = logs.map((log) => [
            new Date(log.createdAt).toLocaleDateString(),
            new Date(log.createdAt).toLocaleTimeString(),
            log.type,
            log.hall ? log.hall.name : 'N/A',
            log.exam ? log.exam.courseName : 'N/A',
            `"${log.message.replace(/"/g, '""')}"`,
            log.deviceResponse || 'N/A',
            log.user ? log.user.username : 'System',
        ]);

        const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=exam-logs-${Date.now()}.csv`);
        res.send(csv);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
