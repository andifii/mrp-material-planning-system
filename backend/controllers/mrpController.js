const db = require('../config/database');

// MRP 核心计算引擎
exports.calculateMRP = (req, res) => {
  const { project_code } = req.body;

  // 清空之前的计算结果
  const clearSQL = project_code 
    ? 'DELETE FROM mrp_results WHERE project_code = ?'
    : 'DELETE FROM mrp_results';
  
  db.run(clearSQL, project_code ? [project_code] : [], (err) => {
    if (err) {
      return res.status(500).json({ success: false, message: '清空旧数据失败' });
    }

    // 开始 MRP 计算
    performMRPCalculation(project_code, (err, results) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'MRP 计算失败', 
          error: err.message 
        });
      }

      res.json({
        success: true,
        message: 'MRP 计算完成',
        data: {
          totalItems: results.length,
          shortageItems: results.filter(r => r.net_requirement > 0).length
        }
      });
    });
  });
};

// 执行 MRP 计算
function performMRPCalculation(projectCode, callback) {
  // 1. 获取所有需求订单
  let orderSQL = `
    SELECT o.*, m.lead_time 
    FROM demand_orders o
    LEFT JOIN materials m ON o.material_code = m.material_code
    WHERE o.status = 'confirmed'
  `;
  
  if (projectCode) {
    orderSQL += ' AND o.project_code = ?';
  }

  db.all(orderSQL, projectCode ? [projectCode] : [], (err, orders) => {
    if (err) return callback(err);

    const results = [];
    let processed = 0;

    if (orders.length === 0) {
      return callback(null, []);
    }

    orders.forEach(order => {
      // 2. 展开 BOM，计算毛需求
      expandBOM(order.material_code, order.demand_quantity, (err, bomExpanded) => {
        if (err) return callback(err);

        bomExpanded.forEach(item => {
          // 3. 查询库存和在途
          getInventoryAndInTransit(item.material_code, order.project_code, (err, inventory) => {
            if (err) return callback(err);

            // 4. 计算净需求
            const grossRequirement = item.total_quantity;
            const availableStock = inventory.current_stock || 0;
            const inTransit = inventory.in_transit || 0;
            const netRequirement = Math.max(0, grossRequirement - availableStock - inTransit);

            // 5. 逆向排程：建议下单日 = 交期 - 提前期
            const deliveryDate = new Date(order.delivery_date);
            const leadTime = inventory.lead_time || 0;
            const suggestedOrderDate = new Date(deliveryDate);
            suggestedOrderDate.setDate(suggestedOrderDate.getDate() - leadTime);

            // 6. 保存计算结果
            const result = {
              project_code: order.project_code,
              material_code: item.material_code,
              gross_requirement: grossRequirement,
              available_stock: availableStock,
              in_transit: inTransit,
              net_requirement: netRequirement,
              suggested_order_date: suggestedOrderDate.toISOString().split('T')[0],
              delivery_date: order.delivery_date
            };

            results.push(result);

            db.run(
              `INSERT INTO mrp_results 
               (project_code, material_code, gross_requirement, available_stock, in_transit, 
                net_requirement, suggested_order_date, delivery_date)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                result.project_code, result.material_code, result.gross_requirement,
                result.available_stock, result.in_transit, result.net_requirement,
                result.suggested_order_date, result.delivery_date
              ]
            );
          });
        });

        processed++;
        if (processed === orders.length) {
          // 等待所有异步操作完成
          setTimeout(() => callback(null, results), 500);
        }
      });
    });
  });
}

// 展开 BOM 树，计算总用量
function expandBOM(materialCode, quantity, callback, level = 0, expanded = []) {
  expanded.push({
    material_code: materialCode,
    total_quantity: quantity,
    level: level
  });

  db.all(
    `SELECT child_code, quantity FROM bom 
     WHERE parent_code = ? AND is_active = 1`,
    [materialCode],
    (err, children) => {
      if (err) return callback(err);

      if (children.length === 0) {
        return callback(null, expanded);
      }

      let completed = 0;
      children.forEach(child => {
        const childQuantity = child.quantity * quantity;
        expandBOM(child.child_code, childQuantity, (err, childExpanded) => {
          if (err) return callback(err);
          
          // 合并子项
          childExpanded.forEach(item => {
            const existing = expanded.find(e => e.material_code === item.material_code);
            if (existing) {
              existing.total_quantity += item.total_quantity;
            } else {
              expanded.push(item);
            }
          });

          completed++;
          if (completed === children.length) {
            callback(null, expanded);
          }
        });
      });
    }
  );
}

// 获取库存和在途数量
function getInventoryAndInTransit(materialCode, projectCode, callback) {
  db.get(
    `SELECT 
       m.current_stock,
       m.lead_time,
       COALESCE(SUM(p.purchase_quantity), 0) as in_transit
     FROM materials m
     LEFT JOIN purchase_orders p ON m.material_code = p.material_code 
       AND p.status IN ('pending', 'confirmed', 'in_transit')
       ${projectCode ? "AND p.project_code = ?" : ""}
     WHERE m.material_code = ?
     GROUP BY m.material_code`,
    projectCode ? [projectCode, materialCode] : [materialCode],
    (err, row) => {
      if (err) return callback(err);
      callback(null, row || { current_stock: 0, in_transit: 0, lead_time: 0 });
    }
  );
}

// 获取 MRP 计算结果
exports.getMRPResults = (req, res) => {
  const { project_code, material_code, shortage_only } = req.query;
  
  let sql = `
    SELECT r.*, m.material_name, m.unit, m.safety_stock
    FROM mrp_results r
    LEFT JOIN materials m ON r.material_code = m.material_code
    WHERE 1=1
  `;
  const params = [];

  if (project_code) {
    sql += ' AND r.project_code = ?';
    params.push(project_code);
  }

  if (material_code) {
    sql += ' AND r.material_code LIKE ?';
    params.push(`%${material_code}%`);
  }

  if (shortage_only === 'true') {
    sql += ' AND r.net_requirement > 0';
  }

  sql += ' ORDER BY r.delivery_date, r.net_requirement DESC';

  db.all(sql, params, (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: results });
  });
};

// 项目视角：查看项目齐套率
exports.getProjectKitRate = (req, res) => {
  const { project_code } = req.params;

  db.all(
    `SELECT 
       r.material_code,
       m.material_name,
       r.gross_requirement,
       r.available_stock,
       r.in_transit,
       r.net_requirement,
       CASE 
         WHEN r.gross_requirement <= (r.available_stock + r.in_transit) THEN '齐套'
         ELSE '缺料'
       END as kit_status
     FROM mrp_results r
     LEFT JOIN materials m ON r.material_code = m.material_code
     WHERE r.project_code = ?`,
    [project_code],
    (err, materials) => {
      if (err) {
        return res.status(500).json({ success: false, message: '查询失败' });
      }

      const totalItems = materials.length;
      const readyItems = materials.filter(m => m.kit_status === '齐套').length;
      const kitRate = totalItems > 0 ? ((readyItems / totalItems) * 100).toFixed(2) : 0;

      res.json({
        success: true,
        data: {
          project_code,
          total_items: totalItems,
          ready_items: readyItems,
          shortage_items: totalItems - readyItems,
          kit_rate: kitRate + '%',
          materials
        }
      });
    }
  );
};

// 物料视角：反查物料关联的项目
exports.getMaterialProjects = (req, res) => {
  const { material_code } = req.params;

  db.all(
    `SELECT DISTINCT
       o.project_code,
       o.demand_quantity,
       o.delivery_date,
       o.status,
       r.net_requirement
     FROM demand_orders o
     LEFT JOIN mrp_results r ON o.project_code = r.project_code 
       AND o.material_code = r.material_code
     WHERE o.material_code = ? OR r.material_code = ?
     ORDER BY o.delivery_date`,
    [material_code, material_code],
    (err, projects) => {
      if (err) {
        return res.status(500).json({ success: false, message: '查询失败' });
      }

      // 获取物料当前库存
      db.get(
        'SELECT * FROM materials WHERE material_code = ?',
        [material_code],
        (err, material) => {
          if (err) {
            return res.status(500).json({ success: false, message: '查询物料失败' });
          }

          res.json({
            success: true,
            data: {
              material,
              related_projects: projects
            }
          });
        }
      );
    }
  );
};

module.exports = exports;

