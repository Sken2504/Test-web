const express = require('express');
const router = express.Router();
const orderHistoryController = require('../controllers/orderHistoryController');
const verifyToken = require('../middleware/authMiddleware');

// API xem lịch sử đơn hàng
router.get('/history', verifyToken, orderHistoryController.getHistory);

module.exports = router;