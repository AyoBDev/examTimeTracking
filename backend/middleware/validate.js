const { body, param, query } = require('express-validator');
const { validationResult } = require('express-validator');

// Middleware to check validation results
const handleValidation = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
        });
    }
    next();
};

// Auth validators
const validateRegister = [
    body('username').trim().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['superadmin', 'halladmin']).withMessage('Invalid role'),
    handleValidation,
];

const validateLogin = [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidation,
];

// Hall validators
const validateHall = [
    body('name').trim().notEmpty().withMessage('Hall name is required'),
    body('location').optional().trim(),
    body('capacity').optional().isInt({ min: 0 }).withMessage('Capacity must be a positive number'),
    body('deviceId').optional().trim(),
    handleValidation,
];

// Exam validators
const validateExam = [
    body('courseName').trim().notEmpty().withMessage('Course name is required'),
    body('courseCode').optional().trim(),
    body('duration').isInt({ min: 1, max: 600 }).withMessage('Duration must be 1-600 minutes'),
    body('hall').isMongoId().withMessage('Valid hall ID is required'),
    body('scheduledStart').isISO8601().withMessage('Valid start time is required'),
    handleValidation,
];

// Param validators
const validateMongoId = [
    param('id').isMongoId().withMessage('Invalid ID format'),
    handleValidation,
];

// Broadcast validator
const validateBroadcast = [
    body('message').trim().notEmpty().withMessage('Broadcast message is required'),
    handleValidation,
];

module.exports = {
    validateRegister,
    validateLogin,
    validateHall,
    validateExam,
    validateMongoId,
    validateBroadcast,
};
