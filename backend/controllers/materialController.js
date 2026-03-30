const db = require('../config/database');

// 获取所有物料
exports.getAllMaterials = (req, res) => {
  const { category, search } = req.query;
  let sql = 'SELECT * FROM materials WHERE 1=1';
  const params = [];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }

  if (search) {
    sql += ' AND (material_code LIKE ? OR material_name LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  sql += ' ORDER BY material_code';

  db.all(sql, params, (err, materials) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: materials });
  });
};

// 获取单个物料详情
exports.getMaterialById = (req, res) => {
  const { code } = req.params;

  db.get('SELECT * FROM materials WHERE material_code = ?', [code], (err, material) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败' });
    }
    if (!material) {
      return res.status(404).json({ success: false, message: '物料不存在' });
    }
    res.json({ success: true, data: material });
  });
};

// 创建物料
exports.createMaterial = (req, res) => {
  const {
    material_code, material_name, model, specification,
    unit, safety_stock, lead_time, unit_price, category
  } = req.body;

  if (!material_code || !material_name) {
    return res.status(400).json({ success: false, message: '物料编码和名称不能为空' });
  }

  db.run(
    `INSERT INTO materials (
      material_code, material_name, model, specification, unit, 
      safety_stock, lead_time, unit_price, category
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [material_code, material_name, model, specification, unit, safety_stock, lead_time, unit_price, category],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ success: false, message: '物料编码已存在' });
        }
        return res.status(500).json({ success: false, message: '创建失败', error: err.message });
      }
      res.json({ success: true, message: '物料创建成功', data: { material_code } });
    }
  );
};

// 更新物料
exports.updateMaterial = (req, res) => {
  const { code } = req.params;
  const {
    material_name, model, specification, unit,
    safety_stock, lead_time, unit_price, category
  } = req.body;

  db.run(
    `UPDATE materials SET 
      material_name = ?, model = ?, specification = ?, unit = ?,
      safety_stock = ?, lead_time = ?, unit_price = ?, category = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE material_code = ?`,
    [material_name, model, specification, unit, safety_stock, lead_time, unit_price, category, code],
    function(err) {
      if (err) {
        return res.status(500).json({ success: false, message: '更新失败', error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ success: false, message: '物料不存在' });
      }
      res.json({ success: true, message: '物料更新成功' });
    }
  );
};

// 删除物料
exports.deleteMaterial = (req, res) => {
  const { code } = req.params;

  db.run('DELETE FROM materials WHERE material_code = ?', [code], function(err) {
    if (err) {
      return res.status(500).json({ success: false, message: '删除失败', error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, message: '物料不存在' });
    }
    res.json({ success: true, message: '物料删除成功' });
  });
};

// 获取库存预警列表
exports.getStockAlerts = (req, res) => {
  db.all(
    `SELECT material_code, material_name, current_stock, safety_stock,
     (safety_stock - current_stock) as suggested_quantity
     FROM materials 
     WHERE current_stock < safety_stock
     ORDER BY (safety_stock - current_stock) DESC`,
    [],
    (err, alerts) => {
      if (err) {
        return res.status(500).json({ success: false, message: '查询失败' });
      }
      res.json({ success: true, data: alerts });
    }
  );
};

