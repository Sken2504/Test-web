const Category = require('../models/categoryModel');

const categoryController = {
  // Tạo danh mục mới
  createCategory: async (req, res) => {
    try {
      const { name } = req.body;
      if (!name) {
        return res.status(400).json({ message: 'Category name is required' });
      }

      const existingCategory = await Category.findOne({ name });
      if (existingCategory) {
        return res.status(400).json({ message: 'Category already exists' });
      }

      const category = await Category.create({ name });
      res.status(201).json({ message: 'Category created successfully', category });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ message: 'Error creating category', error: error.message });
    }
  },

  // Lấy tất cả danh mục
  getAllCategories: async (req, res) => {
    try {
      const categories = await Category.find().sort({ createdAt: -1 });
      res.status(200).json({ message: 'Categories fetched successfully', categories });
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ message: 'Error fetching categories', error: error.message });
    }
  },

  // Xóa danh mục
  deleteCategory: async (req, res) => {
    try {
      const { id } = req.params;
      const category = await Category.findByIdAndDelete(id);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }
      res.status(200).json({ message: 'Category deleted successfully' });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({ message: 'Error deleting category', error: error.message });
    }
  },
};

module.exports = categoryController;