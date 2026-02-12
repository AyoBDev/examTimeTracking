const express = require('express');
const Exam = require('../models/Exam');
const Hall = require('../models/Hall');
const Log = require('../models/Log');
const { protect, authorize } = require('../middleware/auth');
const { validateExam, validateMongoId, validateBroadcast } = require('../middleware/validate');
const { publishCommand, broadcastCommand } = require('../services/mqttService');
const { broadcastExamUpdate } = require('../services/websocketService');

const router = express.Router();

// @route   GET /api/exams
// @desc    Get all exams (with optional filters)
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const { status, hall, from, to } = req.query;
        const query = {};

        if (status) query.status = status;
        if (hall) query.hall = hall;
        if (from || to) {
            query.scheduledStart = {};
            if (from) query.scheduledStart.$gte = new Date(from);
            if (to) query.scheduledStart.$lte = new Date(to);
        }

        const exams = await Exam.find(query)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username')
            .sort({ scheduledStart: -1 });

        res.json({ success: true, count: exams.length, data: exams });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/exams/stats
// @desc    Get dashboard statistics
// @access  Private
router.get('/stats', protect, async (req, res) => {
    try {
        const totalHalls = await Hall.countDocuments();
        const onlineHalls = await Hall.countDocuments({ status: 'online' });
        const activeExams = await Exam.countDocuments({ status: { $in: ['running', 'paused'] } });
        const scheduledExams = await Exam.countDocuments({ status: 'scheduled' });
        const completedToday = await Exam.countDocuments({
            status: 'completed',
            actualEnd: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        });

        const runningExams = await Exam.find({ status: { $in: ['running', 'paused'] } })
            .populate('hall', 'name location deviceId status')
            .sort({ actualStart: -1 });

        res.json({
            success: true,
            data: {
                totalHalls,
                onlineHalls,
                offlineHalls: totalHalls - onlineHalls,
                activeExams,
                scheduledExams,
                completedToday,
                runningExams,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/exams/:id
// @desc    Get single exam
// @access  Private
router.get('/:id', protect, validateMongoId, async (req, res) => {
    try {
        const exam = await Exam.findById(req.params.id)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username');

        if (!exam) {
            return res.status(404).json({ success: false, message: 'Exam not found' });
        }

        res.json({ success: true, data: exam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/exams
// @desc    Create exam session
// @access  Private
router.post('/', protect, validateExam, async (req, res) => {
    try {
        const { courseName, courseCode, duration, hall, scheduledStart } = req.body;

        // Check hall exists
        const hallExists = await Hall.findById(hall);
        if (!hallExists) {
            return res.status(404).json({ success: false, message: 'Hall not found' });
        }

        // Check for conflicts (another running/scheduled exam in same hall at same time)
        const conflict = await Exam.findOne({
            hall,
            status: { $in: ['scheduled', 'running', 'paused'] },
            scheduledStart: {
                $lte: new Date(new Date(scheduledStart).getTime() + duration * 60000),
            },
        });

        if (conflict) {
            return res.status(400).json({
                success: false,
                message: 'Time conflict: another exam is scheduled in this hall during this period',
            });
        }

        const exam = await Exam.create({
            courseName,
            courseCode,
            duration,
            hall,
            scheduledStart,
            remainingTime: duration * 60,
            createdBy: req.user._id,
        });

        const populatedExam = await Exam.findById(exam._id)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username');

        await Log.create({
            type: 'system',
            hall,
            exam: exam._id,
            message: `Exam "${courseName}" scheduled for ${hallExists.name}`,
            user: req.user._id,
        });

        broadcastExamUpdate(populatedExam);
        res.status(201).json({ success: true, data: populatedExam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/exams/:id
// @desc    Update exam session
// @access  Private
router.put('/:id', protect, validateMongoId, async (req, res) => {
    try {
        const exam = await Exam.findById(req.params.id);
        if (!exam) {
            return res.status(404).json({ success: false, message: 'Exam not found' });
        }

        if (exam.status !== 'scheduled') {
            return res.status(400).json({
                success: false,
                message: 'Can only edit scheduled exams',
            });
        }

        const { courseName, courseCode, duration, hall, scheduledStart } = req.body;
        if (courseName) exam.courseName = courseName;
        if (courseCode !== undefined) exam.courseCode = courseCode;
        if (duration) {
            exam.duration = duration;
            exam.remainingTime = duration * 60;
        }
        if (hall) exam.hall = hall;
        if (scheduledStart) exam.scheduledStart = scheduledStart;

        await exam.save();

        const populatedExam = await Exam.findById(exam._id)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username');

        broadcastExamUpdate(populatedExam);
        res.json({ success: true, data: populatedExam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   DELETE /api/exams/:id
// @desc    Delete exam session
// @access  Private (Super Admin)
router.delete('/:id', protect, authorize('superadmin'), validateMongoId, async (req, res) => {
    try {
        const exam = await Exam.findById(req.params.id);
        if (!exam) {
            return res.status(404).json({ success: false, message: 'Exam not found' });
        }

        if (exam.status === 'running') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete a running exam. End it first.',
            });
        }

        await exam.deleteOne();
        res.json({ success: true, message: 'Exam deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============ EXAM CONTROL ROUTES ============

// @route   POST /api/exams/:id/start
// @desc    Start an exam
// @access  Private
router.post('/:id/start', protect, validateMongoId, async (req, res) => {
    try {
        const exam = await Exam.findById(req.params.id).populate('hall');
        if (!exam) {
            return res.status(404).json({ success: false, message: 'Exam not found' });
        }

        if (exam.status !== 'scheduled') {
            return res.status(400).json({ success: false, message: `Cannot start exam with status: ${exam.status}` });
        }

        exam.status = 'running';
        exam.actualStart = new Date();
        exam.remainingTime = exam.duration * 60;
        await exam.save();

        // Send MQTT command
        if (exam.hall && exam.hall.deviceId) {
            publishCommand(exam.hall.deviceId, {
                action: 'start',
                examId: exam._id,
                duration: exam.duration,
                courseName: exam.courseName,
            });
        }

        await Log.create({
            type: 'exam_start',
            hall: exam.hall._id,
            exam: exam._id,
            message: `Exam "${exam.courseName}" started in ${exam.hall.name}`,
            user: req.user._id,
        });

        const populatedExam = await Exam.findById(exam._id)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username');

        broadcastExamUpdate(populatedExam);
        res.json({ success: true, data: populatedExam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/exams/:id/pause
// @desc    Pause an exam
// @access  Private
router.post('/:id/pause', protect, validateMongoId, async (req, res) => {
    try {
        const exam = await Exam.findById(req.params.id).populate('hall');
        if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

        if (exam.status !== 'running') {
            return res.status(400).json({ success: false, message: 'Can only pause a running exam' });
        }

        // Calculate remaining time
        const elapsed = Math.floor((Date.now() - exam.actualStart.getTime()) / 1000);
        const totalPausedTime = exam.pausedAt ? Math.floor((exam.actualStart.getTime() - exam.pausedAt.getTime()) / 1000) : 0;

        exam.status = 'paused';
        exam.pausedAt = new Date();
        exam.remainingTime = Math.max(0, exam.duration * 60 - elapsed + totalPausedTime);
        await exam.save();

        if (exam.hall && exam.hall.deviceId) {
            publishCommand(exam.hall.deviceId, {
                action: 'pause',
                examId: exam._id,
                remainingTime: exam.remainingTime,
            });
        }

        await Log.create({
            type: 'exam_pause',
            hall: exam.hall._id,
            exam: exam._id,
            message: `Exam "${exam.courseName}" paused in ${exam.hall.name}`,
            user: req.user._id,
        });

        const populatedExam = await Exam.findById(exam._id)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username');

        broadcastExamUpdate(populatedExam);
        res.json({ success: true, data: populatedExam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/exams/:id/resume
// @desc    Resume a paused exam
// @access  Private
router.post('/:id/resume', protect, validateMongoId, async (req, res) => {
    try {
        const exam = await Exam.findById(req.params.id).populate('hall');
        if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

        if (exam.status !== 'paused') {
            return res.status(400).json({ success: false, message: 'Can only resume a paused exam' });
        }

        exam.status = 'running';
        exam.pausedAt = null;
        await exam.save();

        if (exam.hall && exam.hall.deviceId) {
            publishCommand(exam.hall.deviceId, {
                action: 'resume',
                examId: exam._id,
                remainingTime: exam.remainingTime,
            });
        }

        await Log.create({
            type: 'exam_resume',
            hall: exam.hall._id,
            exam: exam._id,
            message: `Exam "${exam.courseName}" resumed in ${exam.hall.name}`,
            user: req.user._id,
        });

        const populatedExam = await Exam.findById(exam._id)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username');

        broadcastExamUpdate(populatedExam);
        res.json({ success: true, data: populatedExam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/exams/:id/end
// @desc    Force end an exam
// @access  Private
router.post('/:id/end', protect, validateMongoId, async (req, res) => {
    try {
        const exam = await Exam.findById(req.params.id).populate('hall');
        if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

        if (!['running', 'paused'].includes(exam.status)) {
            return res.status(400).json({ success: false, message: 'Can only end a running or paused exam' });
        }

        exam.status = 'completed';
        exam.actualEnd = new Date();
        exam.remainingTime = 0;
        await exam.save();

        if (exam.hall && exam.hall.deviceId) {
            publishCommand(exam.hall.deviceId, {
                action: 'end',
                examId: exam._id,
            });
        }

        await Log.create({
            type: 'exam_end',
            hall: exam.hall._id,
            exam: exam._id,
            message: `Exam "${exam.courseName}" ended in ${exam.hall.name}`,
            user: req.user._id,
        });

        const populatedExam = await Exam.findById(exam._id)
            .populate('hall', 'name location deviceId status')
            .populate('createdBy', 'username');

        broadcastExamUpdate(populatedExam);
        res.json({ success: true, data: populatedExam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/exams/broadcast
// @desc    Broadcast alert message to all active hall devices
// @access  Private (Super Admin)
router.post('/broadcast', protect, authorize('superadmin'), validateBroadcast, async (req, res) => {
    try {
        const { message } = req.body;

        const activeHalls = await Hall.find({ status: 'online' });
        const hallDeviceIds = activeHalls.filter((h) => h.deviceId).map((h) => h.deviceId);

        const results = broadcastCommand(hallDeviceIds, {
            action: 'alert',
            message,
        });

        await Log.create({
            type: 'alert_broadcast',
            message: `Alert broadcast: "${message}" to ${hallDeviceIds.length} devices`,
            user: req.user._id,
        });

        res.json({
            success: true,
            message: `Alert broadcast to ${hallDeviceIds.length} devices`,
            data: results,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
