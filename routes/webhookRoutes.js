const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

router.post('/momo', webhookController.handleMoMoWebhook);

module.exports = router;