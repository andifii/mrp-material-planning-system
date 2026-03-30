const express = require('express');
const router = express.Router();
const mrpController = require('../controllers/mrpController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use(authenticateToken);

// MRP 计算（计划专员和管理员）
router.post('/calculate', authorizeRoles('planner', 'admin'), mrpController.calculateMRP);
router.get('/results', authorizeRoles('planner', 'admin'), mrpController.getMRPResults);

// 双视角查询
router.get('/project/:project_code/kit-rate', authorizeRoles('planner', 'admin'), mrpController.getProjectKitRate);
router.get('/material/:material_code/projects', authorizeRoles('planner', 'admin'), mrpController.getMaterialProjects);

module.exports = router;

