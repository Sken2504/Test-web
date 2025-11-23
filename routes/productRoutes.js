const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const verifyToken = require('../middleware/authMiddleware'); 
const adminMiddleware = require('../middleware/adminMiddleware');

router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);


router.post('/', verifyToken, adminMiddleware, productController.createProduct);
router.put('/:id', verifyToken, adminMiddleware, productController.updateProduct);
router.delete('/:id', verifyToken, adminMiddleware, productController.deleteProduct);

module.exports = router;