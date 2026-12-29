const express = require('express');
const { revenueReport, servicesReport, renewalsReport } = require('../controllers/reportController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/revenue', revenueReport);
router.get('/services', servicesReport);
router.get('/renewals', renewalsReport);

module.exports = router;
