const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');

// Routes
const authRoutes = require('./routes/authRoutes');
const cartRoutes = require('./routes/cartRoutes');
const checkoutRoutes = require('./routes/checkoutRoutes');
const productRoutes = require('./routes/productRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const orderRoutes = require('./routes/orderRoutes');

// Thiết lập múi giờ Việt Nam
process.env.TZ = 'Asia/Ho_Chi_Minh';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes – sạch sẽ, không trùng lặp
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/products', productRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);

// KẾT NỐI MONGODB – CHỈ 1 DÒNG DUY NHẤT (KHÔNG CÓ OPTION CŨ NÀO HẾT)
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`http://localhost:${PORT}`);
});