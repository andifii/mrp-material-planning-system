const db = require('../config/database');

// 获取所有采购单
exports.getAllPurchaseOrders = (req, res) => {
  const { project_code, status, material_code } = req.query;
  
  let sql = `
    SELECT p.*, m.material_name, m.unit
    FROM purchase_orders p
    LEFT JOIN materials m ON p.material_code = m.material_code
    WHERE 1=1
  `;
  const params = [];

  if (project_code) {
    sql += ' AND p.project_code = ?';
    params.push(project_code);
  }

  if (status) {
    sql += ' AND p.status = ?';
    params.push(status);
  }

  if (material_code) {
    sql += ' AND p.material_code LIKE ?';
    params.push(`%${material_code}%`);
  }

  sql += ' ORDER BY p.expected_date, p.created_at DESC';

  db.all(sql, params, (err, orders) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: orders });
  });
};

// 创建采购单
exports.createPurchaseOrder = (req, res) => {
  const { po_number, project_code, material_code, purchase_quantity, expected_date, supplier } = req.body;

  if (!po_number || !material_code || !purchase_quantity || !expected_date) {
    return res.status(400).json({ success: false, message: '采购单号、物料、数量和预计到货日不能为空' });
  }

  db.run(
    `INSERT INTO purchase_orders 
     (po_number, project_code, material_code, purchase_quantity, expected_date, supplier, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [po_number, project_code, material_code, purchase_quantity, expected_date, supplier, req.user.userId],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ success: false, message: '采购单号已存在' });
        }
        return res.status(500).json({ success: false, message: '创建失败', error: err.message });
      }
      res.json({ success: true, message: '采购单创建成功', data: { po_number } });
    }
  );
};

// 更新采购单状态
exports.updatePurchaseOrderStatus = (req, res) => {
  const { po_number } = req.params;
  const { status } = req.body;

  const allowedStatuses = ['pending', 'confirmed', 'in_transit', 'received', 'cancelled'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: '无效的状态值' });
  }

  db.run(
    'UPDATE purchase_orders SET status = ? WHERE po_number = ?',
    [status, po_number],
    function(err) {
      if (err) {
        return res.status(500).json({ success: false, message: '更新失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ success: false, message: '采购单不存在' });
      }
      res.json({ success: true, message: '状态更新成功' });
    }
  );
};

// 删除采购单
exports.deletePurchaseOrder = (req, res) => {
  const { po_number } = req.params;

  db.run('DELETE FROM purchase_orders WHERE po_number = ?', [po_number], function(err) {
    if (err) {
      return res.status(500).json({ success: false, message: '删除失败' });
    }
    res.json({ success: true, message: '采购单删除成功' });
  });
};

// 获取近期到货提醒
exports.getUpcomingDeliveries = (req, res) => {
  const days = req.query.days || 7;
  
  db.all(
    `SELECT p.*, m.material_name, m.unit
     FROM purchase_orders p
     LEFT JOIN materials m ON p.material_code = m.material_code
     WHERE p.status IN ('pending', 'confirmed', 'in_transit')
       AND DATE(p.expected_date) BETWEEN DATE('now') AND DATE('now', '+' || ? || ' days')
     ORDER BY p.expected_date`,
    [days],
    (err, deliveries) => {
      if (err) {
        return res.status(500).json({ success: false, message: '查询失败' });
      }
      res.json({ success: true, data: deliveries });
    }
  );
};

// 从 MRP 结果生成采购建议
exports.generatePurchaseSuggestions = (req, res) => {
  const { project_code } = req.query;
  
  let sql = `
    SELECT 
      r.project_code,
      r.material_code,
      m.material_name,
      m.unit,
      r.net_requirement as suggested_quantity,
      r.suggested_order_date,
      r.delivery_date as required_date,
      m.lead_time
    FROM mrp_results r
    LEFT JOIN materials m ON r.material_code = m.material_code
    WHERE r.net_requirement > 0
  `;

  if (project_code) {
    sql += ' AND r.project_code = ?';
  }

  sql += ' ORDER BY r.suggested_order_date, r.net_requirement DESC';

  db.all(sql, project_code ? [project_code] : [], (err, suggestions) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败' });
    }
    res.json({ success: true, data: suggestions });
  });
};

module.exports = exports;

