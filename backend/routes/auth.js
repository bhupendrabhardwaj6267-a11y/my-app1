const express = require('express');
const router = express.Router();
const { verifyAppleId } = require('../controllers/authController');

router.post('/verify-apple', verifyAppleId);

module.exports = router;
