const Order = require('../models/orderModel');

const orderHistoryController = {
  getHistory: async (req, res) => {
    try {
      const userId = req.user.id;

      const orders = await Order.find({ userId })
        .populate({
          path: 'items.productId',
          select: 'name price image'
        })
        .sort({ createdAt: -1 });

      res.json({
        message: 'Lấy lịch sử đơn hàng thành công',
        orders,
        total: orders.length
      });
    } catch (err) {
      console.error('Lỗi lấy lịch sử đơn hàng:', err);
      res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
  }
};

module.exports = orderHistoryController;