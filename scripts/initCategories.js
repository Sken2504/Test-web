const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Category = require('../models/categoryModel');

dotenv.config();

const categories = [
  { name: 'Điện thoại' },
  { name: 'Laptop' },
  { name: 'Máy tính bảng' },
  { name: 'Phụ kiện' },
];

const initCategories = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    await Category.deleteMany({});
    console.log('Cleared existing categories');

    await Category.insertMany(categories);
    console.log('Inserted 4 categories');

    mongoose.connection.close();
    console.log('MongoDB connection closed');
  } catch (error) {
    console.error('Error initializing categories:', error);
    mongoose.connection.close();
  }
};

initCategories();