const express = require('express');
const router = express.Router();
const bomController = require('../controllers/bomController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use(authenticateToken);

// 查询 BOM（所有角色）
router.get('/', bomController.getAllBOM);
router.get('/tree/:parent_code', bomController.getBOMTree);

// 管理 BOM（仅管理员）
router.post('/', authorizeRoles('admin'), bomController.createBOM);
router.put('/:id', authorizeRoles('admin'), bomController.updateBOM);
router.delete('/:id', authorizeRoles('admin'), bomController.deleteBOM);
router.post('/import', authorizeRoles('admin'), bomController.importBOM);

module.exports = router;

