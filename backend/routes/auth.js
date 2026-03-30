const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// 公开路由
router.post('/login', authController.login);

// 需要认证的路由
router.get('/me', authenticateToken, authController.getCurrentUser);

// 仅管理员可访问
router.post('/users', authenticateToken, authorizeRoles('admin'), authController.createUser);
router.get('/users', authenticateToken, authorizeRoles('admin'), authController.getUserList);
router.patch('/users/:userId/status', authenticateToken, authorizeRoles('admin'), authController.updateUserStatus);

module.exports = router;

