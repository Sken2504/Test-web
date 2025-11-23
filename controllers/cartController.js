const Cart = require('../models/cartModel');
const Product = require('../models/productModel');

const cartController = {
  addToCart: async (req, res) => {
    try {
      const { productId, quantity } = req.body;
      const userId = req.user.id;

      if (!productId || !quantity || quantity < 1) {
        return res.status(400).json({ message: 'Product ID and valid quantity are required' });
      }

      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      if (product.stock < quantity) {
        return res.status(400).json({ message: 'Insufficient stock' });
      }

      let cart = await Cart.findOne({ userId });

      if (!cart) {
        cart = await Cart.create({
          userId,
          items: [{ productId, quantity }],
        });
      } else {
        const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);

        if (itemIndex > -1) {
          cart.items[itemIndex].quantity += quantity;
        } else {
          cart.items.push({ productId, quantity });
        }
        await cart.save();
      }

      res.status(200).json({ message: 'Product added to cart successfully', cart });
    } catch (error) {
      console.error('Add to cart error:', error);
      res.status(500).json({ message: 'Error adding to cart', error: error.message });
    }
  },
};

module.exports = cartController;