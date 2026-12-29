const express = require('express');
const { listProjects, getProjectById, createProject, updateProject, archiveProject } = require('../controllers/projectController');
const { renewProject, getProjectRenewalHistory } = require('../controllers/renewalController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', listProjects);
router.post('/', createProject);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', archiveProject);
router.post('/:id/renew', renewProject);
router.get('/:id/renewal-history', getProjectRenewalHistory);

module.exports = router;
