const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use(authenticateToken);

// 出入库操作（库管员、计划专员、管理员）
router.get('/transactions', inventoryController.getAllTransactions);
router.post('/transactions', authorizeRoles('warehouse', 'admin'), inventoryController.createTransaction);

// 库存查询（所有角色）
router.get('/summary', inventoryController.getInventorySummary);

// 库存盘点（库管员和管理员）
router.post('/stock-check', authorizeRoles('warehouse', 'admin'), inventoryController.stockCheck);

module.exports = router;

