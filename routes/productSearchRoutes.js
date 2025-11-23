const express = require('express');
const router = express.Router();
// Import trực tiếp hàm đã export
const searchProducts = require('../controllers/productSearchController'); 

// Sử dụng trực tiếp hàm đã import
router.get('/', searchProducts);

module.exports = router;