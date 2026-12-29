const express = require('express');
const { listCategories, createCategory, updateCategory } = require('../controllers/serviceCategoryController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', listCategories);
router.post('/', createCategory);
router.put('/:id', updateCategory);

module.exports = router;
