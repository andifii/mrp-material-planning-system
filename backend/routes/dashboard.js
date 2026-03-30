const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

// 首页数据看板（所有认证用户）
router.get('/', dashboardController.getDashboard);
router.get('/inventory-trend', dashboardController.getInventoryTrend);
router.get('/shortage-report', dashboardController.getShortageReport);

module.exports = router;

