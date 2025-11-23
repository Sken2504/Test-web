const Product = require('../models/productModel');
const Category = require('../models/categoryModel');

// LẤY TẤT CẢ SẢN PHẨM
const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().populate('category', 'name');
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// LẤY 1 SẢN PHẨM
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name');
    if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ================== THÊM SẢN PHẨM – HỖ TRỢ GỬI TÊN HOẶC ID DANH MỤC ==================
const createProduct = async (req, res) => {
  try {
    const { name, price, stock, description, image, category } = req.body;

    if (!name || !price || !stock || !category) {
      return res.status(400).json({ message: 'Thiếu thông tin bắt buộc: name, price, stock, category' });
    }

    let categoryId;

    // Nếu category là ObjectId (24 ký tự hex)
    if (/^[0-9a-fA-F]{24}$/.test(category)) {
      const cat = await Category.findById(category);
      if (!cat) return res.status(400).json({ message: 'Danh mục không tồn tại (ID sai)' });
      categoryId = category;
    } else {
      // Nếu là tên danh mục → tìm trong DB
      const cat = await Category.findOne({
        name: { $regex: '^' + category.trim() + '$', $options: 'i' }
      });
      if (!cat) return res.status(400).json({ message: `Không tìm thấy danh mục: "${category}"` });
      categoryId = cat._id;
    }

    const product = await Product.create({
      name,
      price: Number(price),
      stock: Number(stock),
      description,
      image: image || 'https://via.placeholder.com/300',
      category: categoryId
    });

    const populatedProduct = await Product.findById(product._id).populate('category', 'name');

    res.status(201).json({
      message: 'Thêm sản phẩm thành công!',
      product: populatedProduct
    });

  } catch (err) {
    console.error('Lỗi tạo sản phẩm:', err);
    res.status(500).json({ message: 'Lỗi server', error: err.message });
  }
};

// CẬP NHẬT SẢN PHẨM
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    res.json({ message: 'Cập nhật thành công', product });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// XÓA SẢN PHẨM
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    res.json({ message: 'Xóa thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const productController = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};

module.exports = productController;