const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use(authenticateToken);

// 订单管理（计划专员和管理员）
router.post('/upload', authorizeRoles('planner', 'admin'), orderController.uploadOrder);
router.post('/confirm', authorizeRoles('planner', 'admin'), orderController.confirmOrder);
router.get('/', authorizeRoles('planner', 'admin'), orderController.getAllOrders);
router.delete('/:id', authorizeRoles('planner', 'admin'), orderController.deleteOrder);

module.exports = router;

