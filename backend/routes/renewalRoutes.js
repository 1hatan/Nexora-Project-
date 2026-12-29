const express = require('express');
const {
  listRenewals,
  listUpcomingRenewals,
  listExpiredRenewals,
  triggerRenewalCheck
} = require('../controllers/renewalController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', listRenewals);
router.get('/upcoming', listUpcomingRenewals);
router.get('/expired', listExpiredRenewals);
router.post('/check-now', triggerRenewalCheck);

module.exports = router;
