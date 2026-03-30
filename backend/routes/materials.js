const express = require('express');
const router = express.Router();
const materialController = require('../controllers/materialController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// 所有路由都需要认证
router.use(authenticateToken);

// 查询物料（所有角色）
router.get('/', materialController.getAllMaterials);
router.get('/alerts', materialController.getStockAlerts);
router.get('/:code', materialController.getMaterialById);

// 管理物料（仅管理员）
router.post('/', authorizeRoles('admin'), materialController.createMaterial);
router.put('/:code', authorizeRoles('admin'), materialController.updateMaterial);
router.delete('/:code', authorizeRoles('admin'), materialController.deleteMaterial);

module.exports = router;

