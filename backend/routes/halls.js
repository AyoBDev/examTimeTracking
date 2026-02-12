const express = require('express');
const Hall = require('../models/Hall');
const Log = require('../models/Log');
const { protect, authorize } = require('../middleware/auth');
const { validateHall, validateMongoId } = require('../middleware/validate');
const { broadcastHallUpdate } = require('../services/websocketService');

const router = express.Router();

// @route   GET /api/halls
// @desc    Get all halls
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const halls = await Hall.find().sort({ name: 1 });
        res.json({ success: true, count: halls.length, data: halls });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/halls/:id
// @desc    Get single hall
// @access  Private
router.get('/:id', protect, validateMongoId, async (req, res) => {
    try {
        const hall = await Hall.findById(req.params.id);
        if (!hall) {
            return res.status(404).json({ success: false, message: 'Hall not found' });
        }
        res.json({ success: true, data: hall });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   POST /api/halls
// @desc    Create a new hall
// @access  Private (Super Admin)
router.post('/', protect, authorize('superadmin'), validateHall, async (req, res) => {
    try {
        const { name, location, capacity, deviceId } = req.body;

        const existing = await Hall.findOne({ name });
        if (existing) {
            return res.status(400).json({ success: false, message: 'Hall with this name already exists' });
        }

        const hall = await Hall.create({ name, location, capacity, deviceId });

        await Log.create({
            type: 'system',
            hall: hall._id,
            message: `Hall "${name}" created`,
            user: req.user._id,
        });

        broadcastHallUpdate(hall);
        res.status(201).json({ success: true, data: hall });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   PUT /api/halls/:id
// @desc    Update hall
// @access  Private (Super Admin)
router.put('/:id', protect, authorize('superadmin'), validateMongoId, validateHall, async (req, res) => {
    try {
        const hall = await Hall.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });

        if (!hall) {
            return res.status(404).json({ success: false, message: 'Hall not found' });
        }

        await Log.create({
            type: 'system',
            hall: hall._id,
            message: `Hall "${hall.name}" updated`,
            user: req.user._id,
        });

        broadcastHallUpdate(hall);
        res.json({ success: true, data: hall });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   DELETE /api/halls/:id
// @desc    Delete hall
// @access  Private (Super Admin)
router.delete('/:id', protect, authorize('superadmin'), validateMongoId, async (req, res) => {
    try {
        const hall = await Hall.findById(req.params.id);
        if (!hall) {
            return res.status(404).json({ success: false, message: 'Hall not found' });
        }

        await Log.create({
            type: 'system',
            message: `Hall "${hall.name}" deleted`,
            user: req.user._id,
        });

        await hall.deleteOne();
        res.json({ success: true, message: 'Hall deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/halls/:id/logs
// @desc    Get device connection logs for a hall
// @access  Private
router.get('/:id/logs', protect, validateMongoId, async (req, res) => {
    try {
        const hall = await Hall.findById(req.params.id);
        if (!hall) {
            return res.status(404).json({ success: false, message: 'Hall not found' });
        }

        // Return the last 100 connection logs
        const logs = hall.connectionLogs.slice(-100).reverse();
        res.json({ success: true, count: logs.length, data: logs });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
