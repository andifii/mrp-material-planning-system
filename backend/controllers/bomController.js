const db = require('../config/database');

// 获取所有 BOM
exports.getAllBOM = (req, res) => {
  const { parent_code, is_active } = req.query;
  let sql = `
    SELECT b.*, 
           p.material_name as parent_name,
           c.material_name as child_name,
           c.unit as child_unit
    FROM bom b
    LEFT JOIN materials p ON b.parent_code = p.material_code
    LEFT JOIN materials c ON b.child_code = c.material_code
    WHERE 1=1
  `;
  const params = [];

  if (parent_code) {
    sql += ' AND b.parent_code = ?';
    params.push(parent_code);
  }

  if (is_active !== undefined) {
    sql += ' AND b.is_active = ?';
    params.push(is_active);
  }

  sql += ' ORDER BY b.parent_code, b.level, b.child_code';

  db.all(sql, params, (err, boms) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: boms });
  });
};

// 获取 BOM 树形结构
exports.getBOMTree = (req, res) => {
  const { parent_code } = req.params;

  // 递归查询 BOM 结构
  const buildBOMTree = (parentCode, callback) => {
    db.all(
      `SELECT b.*, 
              c.material_name, c.unit, c.current_stock
       FROM bom b
       LEFT JOIN materials c ON b.child_code = c.material_code
       WHERE b.parent_code = ? AND b.is_active = 1
       ORDER BY b.level, b.child_code`,
      [parentCode],
      (err, children) => {
        if (err) return callback(err);
        
        let completed = 0;
        if (children.length === 0) return callback(null, []);

        children.forEach((child, index) => {
          buildBOMTree(child.child_code, (err, subChildren) => {
            if (err) return callback(err);
            children[index].children = subChildren;
            completed++;
            if (completed === children.length) {
              callback(null, children);
            }
          });
        });
      }
    );
  };

  buildBOMTree(parent_code, (err, tree) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: tree });
  });
};

// 创建 BOM
exports.createBOM = (req, res) => {
  const { parent_code, child_code, quantity, level, version } = req.body;

  if (!parent_code || !child_code || !quantity) {
    return res.status(400).json({ success: false, message: '父项、子项和用量不能为空' });
  }

  // 防止循环引用
  if (parent_code === child_code) {
    return res.status(400).json({ success: false, message: '父项和子项不能相同' });
  }

  db.run(
    `INSERT INTO bom (parent_code, child_code, quantity, level, version)
     VALUES (?, ?, ?, ?, ?)`,
    [parent_code, child_code, quantity, level || 1, version || 'V1.0'],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ success: false, message: '该 BOM 关系已存在' });
        }
        return res.status(500).json({ success: false, message: '创建失败', error: err.message });
      }
      res.json({ success: true, message: 'BOM 创建成功', data: { bom_id: this.lastID } });
    }
  );
};

// 更新 BOM
exports.updateBOM = (req, res) => {
  const { id } = req.params;
  const { quantity, level, version, is_active } = req.body;

  db.run(
    `UPDATE bom SET quantity = ?, level = ?, version = ?, is_active = ?
     WHERE bom_id = ?`,
    [quantity, level, version, is_active, id],
    function(err) {
      if (err) {
        return res.status(500).json({ success: false, message: '更新失败', error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ success: false, message: 'BOM 不存在' });
      }
      res.json({ success: true, message: 'BOM 更新成功' });
    }
  );
};

// 删除 BOM
exports.deleteBOM = (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM bom WHERE bom_id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, message: '删除失败', error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, message: 'BOM 不存在' });
    }
    res.json({ success: true, message: 'BOM 删除成功' });
  });
};

// 批量导入 BOM
exports.importBOM = (req, res) => {
  const { bomList } = req.body;

  if (!Array.isArray(bomList) || bomList.length === 0) {
    return res.status(400).json({ success: false, message: '导入数据不能为空' });
  }

  const stmt = db.prepare(
    `INSERT OR REPLACE INTO bom (parent_code, child_code, quantity, level, version)
     VALUES (?, ?, ?, ?, ?)`
  );

  let successCount = 0;
  let errorCount = 0;

  bomList.forEach(item => {
    stmt.run([
      item.parent_code,
      item.child_code,
      item.quantity,
      item.level || 1,
      item.version || 'V1.0'
    ], (err) => {
      if (err) errorCount++;
      else successCount++;
    });
  });

  stmt.finalize(() => {
    res.json({
      success: true,
      message: `批量导入完成，成功: ${successCount}, 失败: ${errorCount}`,
      data: { successCount, errorCount }
    });
  });
};

