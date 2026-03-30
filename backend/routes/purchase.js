const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use(authenticateToken);

// 采购单管理（计划专员和管理员）
router.get('/', authorizeRoles('planner', 'admin'), purchaseController.getAllPurchaseOrders);
router.post('/', authorizeRoles('planner', 'admin'), purchaseController.createPurchaseOrder);
router.patch('/:po_number/status', authorizeRoles('planner', 'admin'), purchaseController.updatePurchaseOrderStatus);
router.delete('/:po_number', authorizeRoles('planner', 'admin'), purchaseController.deletePurchaseOrder);

// 到货提醒和采购建议
router.get('/upcoming', authorizeRoles('planner', 'admin'), purchaseController.getUpcomingDeliveries);
router.get('/suggestions', authorizeRoles('planner', 'admin'), purchaseController.generatePurchaseSuggestions);

module.exports = router;

