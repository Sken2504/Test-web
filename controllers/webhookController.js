const Order = require('../models/orderModel');
const Product = require('../models/productModel');
const crypto = require('crypto');

const webhookController = {
  handleMoMoWebhook: async (req, res) => {
    try {
      const { orderId, resultCode, transId } = req.body;
      const order = await Order.findOne({ momoTransactionId: transId });
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (resultCode === 0) {
        order.status = 'completed';
        await order.save();
        console.log(`MoMo payment successful for order ${order._id}`);
      } else {
        order.status = 'cancelled';
        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stock: item.quantity },
          });
        }
        await order.save();
        console.log(`MoMo payment failed for order ${order._id}`);
      }

      res.status(200).json({ message: 'MoMo webhook processed' });
    } catch (error) {
      console.error('MoMo webhook error:', error);
      res.status(500).json({ message: 'Webhook error' });
    }
  },

  handleVNPayWebhook: async (req, res) => {
    try {
      const vnp_Params = req.query;
      const secureHash = vnp_Params.vnp_SecureHash;
      delete vnp_Params.vnp_SecureHash;
      delete vnp_Params.vnp_SecureHashType;

      const hashSecret = process.env.VNPAY_HASH_SECRET;
      const signed = Object.keys(vnp_Params)
        .sort()
        .map(key => `${key}=${encodeURIComponent(vnp_Params[key]).replace(/%20/g, '+')}`)
        .join('&');
      const calculatedHash = crypto.createHmac('sha512', hashSecret).update(signed).digest('hex');

      if (secureHash !== calculatedHash) {
        return res.status(400).json({ message: 'Invalid signature' });
      }

      const orderId = vnp_Params.vnp_TxnRef;
      const responseCode = vnp_Params.vnp_ResponseCode;
      const transactionNo = vnp_Params.vnp_TransactionNo;

      const order = await Order.findOne({ vnpayTransactionId: orderId });
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (responseCode === '00') {
        order.status = 'completed';
        order.vnpayTransactionId = transactionNo;
        await order.save();
        console.log(`VNPAY payment successful for order ${order._id}, transactionNo: ${transactionNo}`);
      } else {
        order.status = 'cancelled';
        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stock: item.quantity },
          });
        }
        await order.save();
        console.log(`VNPAY payment failed for order ${order._id}: ${responseCode}`);
      }

      res.status(200).json({ message: 'VNPAY webhook processed' });
    } catch (error) {
      console.error('VNPAY webhook error:', error);
      res.status(500).json({ message: 'Webhook error' });
    }
  },
};

module.exports = webhookController;