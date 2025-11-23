const express = require('express');
const router = express.Router();
const checkoutController = require('../controllers/checkoutController');
const verifyToken = require('../middleware/authMiddleware');


router.post('/create-payment', verifyToken, checkoutController.createPayment);

module.exports = router;