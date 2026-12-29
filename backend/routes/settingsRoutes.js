const express = require('express');
const { updateProfile, changePassword, listActivityLogs } = require('../controllers/settingsController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.put('/profile', updateProfile);
router.put('/password', changePassword);
router.get('/activity-logs', listActivityLogs);

module.exports = router;
