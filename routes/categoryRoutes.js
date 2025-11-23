const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const verifyToken = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware'); // >> ĐẢM BẢO CÓ IMPORT ĐÚNG

router.post('/', verifyToken, adminMiddleware, categoryController.createCategory);
router.get('/', categoryController.getAllCategories);
router.delete('/:id', verifyToken, adminMiddleware, categoryController.deleteCategory);

module.exports = router;