const express = require('express');
const router = express.Router();
const {
  register,
  login,
  googleLogin,
  me,
  updateProfile,
  logout,
  forgotPassword,
  resetPassword,
} = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth.middleware');

// Mounted at /api/auth
router.post('/register', register);
router.post('/googleLogin', googleLogin);
router.post('/login', login);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, updateProfile);

module.exports = router;
