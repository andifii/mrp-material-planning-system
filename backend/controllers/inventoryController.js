const db = require('../config/database');

// 获取所有出入库流水
exports.getAllTransactions = (req, res) => {
  const { material_code, transaction_type, start_date, end_date } = req.query;
  
  let sql = `
    SELECT t.*, m.material_name, m.unit, u.username as operator_name
    FROM inventory_transactions t
    LEFT JOIN materials m ON t.material_code = m.material_code
    LEFT JOIN users u ON t.operator_id = u.user_id
    WHERE 1=1
  `;
  const params = [];

  if (material_code) {
    sql += ' AND t.material_code LIKE ?';
    params.push(`%${material_code}%`);
  }

  if (transaction_type) {
    sql += ' AND t.transaction_type = ?';
    params.push(transaction_type);
  }

  if (start_date) {
    sql += ' AND DATE(t.transaction_time) >= ?';
    params.push(start_date);
  }

  if (end_date) {
    sql += ' AND DATE(t.transaction_time) <= ?';
    params.push(end_date);
  }

  sql += ' ORDER BY t.transaction_time DESC LIMIT 1000';

  db.all(sql, params, (err, transactions) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: transactions });
  });
};

// 创建出入库记录
exports.createTransaction = (req, res) => {
  const { material_code, transaction_type, quantity, related_order, project_code, remark } = req.body;

  if (!material_code || !transaction_type || !quantity) {
    return res.status(400).json({ success: false, message: '物料编码、类型和数量不能为空' });
  }

  const operatorId = req.user.userId;
  const actualQuantity = transaction_type === 'in' ? quantity : -quantity;

  // 开始事务
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    // 1. 插入流水记录
    db.run(
      `INSERT INTO inventory_transactions 
       (material_code, transaction_type, quantity, related_order, project_code, operator_id, remark)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [material_code, transaction_type, Math.abs(quantity), related_order, project_code, operatorId, remark],
      function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ success: false, message: '创建记录失败', error: err.message });
        }

        // 2. 更新物料库存
        db.run(
          `UPDATE materials 
           SET current_stock = current_stock + ?,
               updated_at = CURRENT_TIMESTAMP
           WHERE material_code = ?`,
          [actualQuantity, material_code],
          function(err) {
            if (err) {
              db.run('ROLLBACK');
              return res.status(500).json({ success: false, message: '更新库存失败', error: err.message });
            }

            // 3. 如果是采购入库，更新采购单状态
            if (transaction_type === 'in' && related_order) {
              db.run(
                `UPDATE purchase_orders 
                 SET status = 'received' 
                 WHERE po_number = ?`,
                [related_order]
              );
            }

            db.run('COMMIT');

            res.json({
              success: true,
              message: transaction_type === 'in' ? '入库成功' : '出库成功',
              data: { transaction_id: this.lastID }
            });
          }
        );
      }
    );
  });
};

// 获取库存汇总
exports.getInventorySummary = (req, res) => {
  const { low_stock_only } = req.query;

  let sql = `
    SELECT 
      m.*,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'in' THEN t.quantity ELSE 0 END), 0) as total_in,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'out' THEN t.quantity ELSE 0 END), 0) as total_out,
      CASE 
        WHEN m.current_stock < m.safety_stock THEN '预警'
        WHEN m.current_stock < m.safety_stock * 1.5 THEN '偏低'
        ELSE '正常'
      END as stock_status
    FROM materials m
    LEFT JOIN inventory_transactions t ON m.material_code = t.material_code
    WHERE 1=1
  `;

  if (low_stock_only === 'true') {
    sql += ' AND m.current_stock < m.safety_stock';
  }

  sql += ' GROUP BY m.material_code ORDER BY stock_status DESC, m.material_code';

  db.all(sql, [], (err, summary) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: summary });
  });
};

// 库存盘点
exports.stockCheck = (req, res) => {
  const { material_code, actual_quantity, remark } = req.body;

  if (!material_code || actual_quantity === undefined) {
    return res.status(400).json({ success: false, message: '物料编码和实际数量不能为空' });
  }

  // 查询当前库存
  db.get(
    'SELECT current_stock FROM materials WHERE material_code = ?',
    [material_code],
    (err, material) => {
      if (err || !material) {
        return res.status(404).json({ success: false, message: '物料不存在' });
      }

      const difference = actual_quantity - material.current_stock;
      const transactionType = difference >= 0 ? 'in' : 'out';

      if (difference === 0) {
        return res.json({ success: true, message: '库存准确，无需调整' });
      }

      // 创建盘点调整记录
      db.run(
        `INSERT INTO inventory_transactions 
         (material_code, transaction_type, quantity, related_order, operator_id, remark)
         VALUES (?, ?, ?, '盘点调整', ?, ?)`,
        [material_code, transactionType, Math.abs(difference), req.user.userId, remark || '库存盘点调整'],
        function(err) {
          if (err) {
            return res.status(500).json({ success: false, message: '盘点调整失败' });
          }

          // 更新库存
          db.run(
            'UPDATE materials SET current_stock = ?, updated_at = CURRENT_TIMESTAMP WHERE material_code = ?',
            [actual_quantity, material_code],
            (err) => {
              if (err) {
                return res.status(500).json({ success: false, message: '更新库存失败' });
              }

              res.json({
                success: true,
                message: '盘点完成',
                data: {
                  original_stock: material.current_stock,
                  actual_stock: actual_quantity,
                  difference: difference
                }
              });
            }
          );
        }
      );
    }
  );
};

module.exports = exports;

