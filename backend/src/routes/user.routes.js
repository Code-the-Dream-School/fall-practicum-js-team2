const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const { getUserProfile } = require('../controllers/user.controller');

// Mounted at /api/users
router.get('/profile', requireAuth, getUserProfile);

module.exports = router;