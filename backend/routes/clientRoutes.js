const express = require('express');
const { listClients, getClientById, createClient, updateClient, archiveClient } = require('../controllers/clientController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', listClients);
router.post('/', createClient);
router.get('/:id', getClientById);
router.put('/:id', updateClient);
router.delete('/:id', archiveClient);

module.exports = router;
