const Product = require('../models/productModel');
const Category = require('../models/categoryModel');

const productSearchController = {
  // GET /api/products/search?q=iphone&category=Laptop&minPrice=10000000&maxPrice=30000000&sort=price-desc
  searchProducts: async (req, res) => {
    try {
      const {
        q,                  // từ khóa tìm tên sản phẩm
        category,           // tên hoặc ID danh mục
        minPrice,
        maxPrice,
        sort = 'newest',    // newest, price-asc, price-desc
        page = 1,
        limit = 12
      } = req.query;

      // Điều kiện lọc
      let query = { stock: { $gt: 0 } }; // chỉ lấy hàng còn

      // Tìm theo từ khóa
      if (q) {
        query.name = { $regex: q, $options: 'i' }; // không phân biệt hoa thường
      }

      // Lọc theo danh mục
      if (category) {
        const cat = await Category.findOne({
          $or: [{ _id: category }, { name: { $regex: category, $options: 'i' } }]
        });
        if (cat) query.category = cat._id;
      }

      // Lọc giá
      if (minPrice || maxPrice) {
        query.price = {};
        if (minPrice) query.price.$gte = Number(minPrice);
        if (maxPrice) query.price.$lte = Number(maxPrice);
      }

      // Sắp xếp
      let sortOption = { createdAt: -1 }; // mặc định mới nhất
      if (sort === 'price-asc') sortOption = { price: 1 };
      if (sort === 'price-desc') sortOption = { price: -1 };

      const skip = (page - 1) * limit;

      const [products, total] = await Promise.all([
        Product.find(query)
          .populate('category', 'name')
          .sort(sortOption)
          .skip(skip)
          .limit(Number(limit)),
        Product.countDocuments(query)
      ]);

      res.json({
        message: 'Tìm kiếm thành công',
        products,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (err) {
      console.error('Search error:', err);
      res.status(500).json({ message: 'Lỗi tìm kiếm', error: err.message });
    }
  }
};

module.exports = productSearchController;