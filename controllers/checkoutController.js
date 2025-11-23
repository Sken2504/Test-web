const axios = require('axios');
const crypto = require('crypto');
const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Product = require('../models/productModel');

// ==================== MoMo ====================
const createMoMoSignature = (data, secretKey) => {
  const raw = Object.keys(data).sort().map(k => `${k}=${data[k]}`).join('&');
  return crypto.createHmac('sha256', secretKey).update(raw).digest('hex');
};

const createMoMoPayment = async (orderId, amount, orderInfo, returnUrl, notifyUrl, extraData) => {
  const partnerCode = process.env.MOMO_PARTNER_CODE;
  const accessKey = process.env.MOMO_ACCESS_KEY;
  const secretKey = process.env.MOMO_SECRET_KEY;
  const env = process.env.MOMO_ENVIRONMENT || 'sandbox';
  const baseUrl = env === 'sandbox' ? 'https://test-payment.momo.vn' : 'https://payment.momo.vn';

  const requestId = Date.now().toString();
  const rawData = {
    partnerCode, accessKey, requestId,
    amount: amount.toString(), orderId, orderInfo,
    redirectUrl: returnUrl, ipnUrl: notifyUrl,
    requestType: 'payWithATM', extraData, lang: 'vi'
  };

  const signature = createMoMoSignature(rawData, secretKey);
  const body = { ...rawData, signature };

  const res = await axios.post(`${baseUrl}/v2/gateway/api/create`, body);
  if (res.data.resultCode === 0) {
    return {
      payUrl: res.data.payUrl,
      qrCode: res.data.qrCodeUrl || null,
      transId: res.data.orderId
    };
  }
  throw new Error(`MoMo error: ${JSON.stringify(res.data)}`);
};

// ==================== VietQR ====================
const createVietQRPayment = async (orderId, amount) => {
  const bankCode = process.env.VIETQR_BANK_CODE || 'MB';
  const accountNo = process.env.VIETQR_ACCOUNT_NUMBER;
  const accountName = process.env.VIETQR_ACCOUNT_NAME || 'SHOP TEST';
  const template = process.env.VIETQR_TEMPLATE || 'compact';
  const addInfo = `Don hang ${orderId} - ${amount.toLocaleString()}đ`;

  const qrUrl = `https://img.vietqr.io/image/${bankCode}-${accountNo}-${template}.png?amount=${amount}&addInfo=${encodeURIComponent(addInfo)}&accountName=${encodeURIComponent(accountName)}`;

  return { payUrl: qrUrl, qrCode: qrUrl };
};

// ==================== VNPAY ====================
const formatDateTime = (date) => {
  const pad = n => n.toString().padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
};

const createVNPayPayment = async (orderId, amount, orderInfo) => {
  const tmnCode = process.env.VNPAY_TMN_CODE;
  const secret = process.env.VNPAY_HASH_SECRET;
  const returnUrl = process.env.VNPAY_RETURN_URL;
  const env = process.env.VNPAY_ENVIRONMENT || 'sandbox';

  const now = new Date(Date.now() + 7 * 60 * 60 * 1000); // UTC+7
  const expire = new Date(now.getTime() + 30 * 60 * 1000); // 30 phút

  console.log('VNPAY CreateDate:', formatDateTime(now));
  console.log('VNPAY ExpireDate:', formatDateTime(expire));

  const params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Amount: amount * 100,
    vnp_CreateDate: formatDateTime(now),
    vnp_CurrCode: 'VND',
    vnp_IpAddr: '127.0.0.1',
    vnp_Locale: 'vn',
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: '250000',
    vnp_ReturnUrl: returnUrl,
    vnp_TxnRef: orderId,
    vnp_ExpireDate: formatDateTime(expire),
  };

  const sorted = Object.keys(params).sort().map(k => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`).join('&');
  params.vnp_SecureHash = crypto.createHmac('sha512', secret).update(sorted).digest('hex');

  const payUrl = `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?${sorted}&vnp_SecureHash=${params.vnp_SecureHash}`;
  const qrSize = process.env.VNPAY_QR_SIZE || '1080';
  const qrUrl = `https://sandbox.vnpayment.vn/qrpayment/api/qrcode?${sorted}&vnp_SecureHash=${params.vnp_SecureHash}&size=${qrSize}`;

  return { payUrl, qrCode: qrUrl, transId: orderId };
};

// ==================== CHECKOUT CONTROLLER ====================
const checkoutController = {
  // 1. Tạo thanh toán
  createPayment: async (req, res) => {
    try {
      const { paymentMethod = 'MoMo' } = req.body;
      const userId = req.user.id;

      const cart = await Cart.findOne({ userId }).populate('items.productId');
      if (!cart || cart.items.length === 0) return res.status(400).json({ message: 'Giỏ hàng trống' });

      let total = 0;
      const orderItems = [];
      for (const item of cart.items) {
        const product = item.productId;
        if (product.stock < item.quantity) return res.status(400).json({ message: `Không đủ hàng: ${product.name}` });
        total += product.price * item.quantity;
        orderItems.push({ productId: product._id, quantity: item.quantity, price: product.price });
      }

      const orderId = `ORDER_${Date.now()}`;
      const orderInfo = `Thanh toan don hang ${orderId}`;
      const returnUrl = process.env.MOMO_RETURN_URL || 'http://localhost:3000/success';
      const notifyUrl = process.env.MOMO_WEBHOOK_URL || 'http://localhost:5000/api/webhook/momo';
      const extraData = Buffer.from(JSON.stringify({ userId })).toString('base64');

      let paymentRes;
      if (paymentMethod === 'MoMo') paymentRes = await createMoMoPayment(orderId, total, orderInfo, returnUrl, notifyUrl, extraData);
      else if (paymentMethod === 'VietQR') paymentRes = await createVietQRPayment(orderId, total);
      else if (paymentMethod === 'VNPAY') paymentRes = await createVNPayPayment(orderId, total, orderInfo);
      else return res.status(400).json({ message: 'Phương thức không hỗ trợ' });

      // Tạo đơn hàng pending
      const order = await Order.create({
        userId, items: orderItems, total, status: 'pending', paymentMethod,
        momoTransactionId: paymentMethod === 'MoMo' ? paymentRes.transId : null,
        vnpayTransactionId: paymentMethod === 'VNPAY' ? paymentRes.transId : null,
      });

      // Giảm stock + xóa giỏ
      for (const item of cart.items) {
        await Product.findByIdAndUpdate(item.productId._id, { $inc: { stock: -item.quantity } });
      }
      await Cart.findOneAndDelete({ userId });

      res.json({
        message: 'Tạo link thanh toán thành công',
        orderId: order._id,
        total,
        payUrl: paymentRes.payUrl,
        qrCode: paymentRes.qrCode || null,
      });
    } catch (err) {
      console.error('Checkout error:', err);
      res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
  },

  // 2. LẤY CHI TIẾT ĐƠN HÀNG (FEN ĐÃ DÙNG ROUTE NÀY)
  getOrder: async (req, res) => {
    try {
      const { orderId } = req.params;
      const order = await Order.findById(orderId)
        .populate({ path: 'items.productId', select: 'name price image' });

      if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });

      res.json({ message: 'Lấy thông tin đơn hàng thành công', order });
    } catch (err) {
      console.error('Get order error:', err);
      res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
  },
};

module.exports = checkoutController;