const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Tên sản phẩm là bắt buộc'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Giá sản phẩm là bắt buộc'],
    min: [0, 'Giá không được âm']
  },
  stock: {
    type: Number,
    required: [true, 'Số lượng là bắt buộc'],
    min: [0, 'Tồn kho không được âm'],
    default: 0
  },
  description: {
    type: String,
    trim: true
  },
  image: {
    type: String,
    default: 'https://via.placeholder.com/300'
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Danh mục sản phẩm là bắt buộc']
  }
}, {
  timestamps: true
});

// CHO PHÉP GỬI TÊN DANH MỤC → TỰ ĐỘNG CHUYỂN THÀNH ID
productSchema.pre('save', async function(next) {
  if (!this.isModified('category')) return next();

  const value = this.category;

  // Nếu là ObjectId hợp lệ
  if (mongoose.Types.ObjectId.isValid(value)) {
    const cat = await mongoose.model('Category').findById(value);
    if (cat) return next();
    return next(new Error('Danh mục không tồn tại'));
  }

  // Nếu là tên danh mục
  const cat = await mongoose.model('Category').findOne({
    name: { $regex: '^' + value.trim() + '$', $options: 'i' }
  });

  if (!cat) {
    return next(new Error(`Không tìm thấy danh mục: "${value}"`));
  }

  this.category = cat._id;
  next();
});

module.exports = mongoose.model('Product', productSchema);