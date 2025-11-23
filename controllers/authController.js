const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/userModel');

const authController = {
  register: async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      // Khi đăng ký, người dùng mặc định sẽ có role: 'user' (được đặt trong userModel)
      const user = await User.create({ email, password: hashedPassword });

      res.status(201).json({ message: 'User registered successfully', userId: user._id });
    } catch (error) {
      console.error('Register error:', error.message, error.stack);
      res.status(500).json({ message: 'Error registering user', error: error.message });
    }
  },

  login: async (req, res) => {
    try {
      const { email, password } = req.body;
      console.log('Login attempt:', { email, password: password ? '[provided]' : '[missing]' });

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const user = await User.findOne({ email });
      if (!user) {
        console.log('User not found:', email);
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      console.log('User found:', user.email);

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        console.log('Password mismatch for:', email);
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      console.log('Password matched for:', email);

      if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET is not defined');
        return res.status(500).json({ message: 'Server configuration error' });
      }

      const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
      console.log('Token generated for:', email);

      res.status(200).json({ message: 'Login successful', token });
    } catch (error) {
      console.error('Login error:', error.message, error.stack);
      res.status(500).json({ message: 'Error logging in', error: error.message });
    }
  },
};

module.exports = authController;