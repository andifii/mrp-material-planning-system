const db = require('../config/database');

// 获取首页数据看板
exports.getDashboard = (req, res) => {
  const dashboardData = {};

  // 1. 库存预警统计
  db.all(
    `SELECT 
       material_code, 
       material_name, 
       current_stock, 
       safety_stock,
       (safety_stock - current_stock) as suggested_quantity
     FROM materials 
     WHERE current_stock < safety_stock
     ORDER BY (safety_stock - current_stock) DESC
     LIMIT 10`,
    [],
    (err, stockAlerts) => {
      if (err) {
        return res.status(500).json({ success: false, message: '查询库存预警失败' });
      }
      dashboardData.stockAlerts = stockAlerts;

      // 2. 近期到货提醒（未来7天）
      db.all(
        `SELECT 
           p.expected_date,
           p.po_number,
           p.material_code,
           m.material_name,
           p.purchase_quantity,
           p.project_code,
           p.status
         FROM purchase_orders p
         LEFT JOIN materials m ON p.material_code = m.material_code
         WHERE p.status IN ('pending', 'confirmed', 'in_transit')
           AND DATE(p.expected_date) BETWEEN DATE('now') AND DATE('now', '+7 days')
         ORDER BY p.expected_date`,
        [],
        (err, upcomingDeliveries) => {
          if (err) {
            return res.status(500).json({ success: false, message: '查询到货提醒失败' });
          }
          dashboardData.upcomingDeliveries = upcomingDeliveries;

          // 3. 项目执行概况
          db.all(
            `SELECT 
               project_code,
               COUNT(DISTINCT material_code) as total_materials,
               SUM(CASE WHEN net_requirement = 0 THEN 1 ELSE 0 END) as ready_materials,
               COUNT(DISTINCT material_code) - SUM(CASE WHEN net_requirement = 0 THEN 1 ELSE 0 END) as shortage_materials
             FROM mrp_results
             GROUP BY project_code`,
            [],
            (err, projectStats) => {
              if (err) {
                return res.status(500).json({ success: false, message: '查询项目概况失败' });
              }
              dashboardData.projectStats = projectStats;

              // 4. 系统总体统计
              db.get(
                `SELECT 
                   (SELECT COUNT(*) FROM materials) as total_materials,
                   (SELECT COUNT(*) FROM materials WHERE current_stock < safety_stock) as low_stock_count,
                   (SELECT COUNT(DISTINCT project_code) FROM demand_orders WHERE status = 'confirmed') as active_projects,
                   (SELECT COUNT(*) FROM purchase_orders WHERE status IN ('pending', 'confirmed', 'in_transit')) as pending_purchases
                `,
                [],
                (err, systemStats) => {
                  if (err) {
                    return res.status(500).json({ success: false, message: '查询系统统计失败' });
                  }
                  dashboardData.systemStats = systemStats;

                  // 5. 最近的出入库记录
                  db.all(
                    `SELECT 
                       t.transaction_id,
                       t.material_code,
                       m.material_name,
                       t.transaction_type,
                       t.quantity,
                       t.transaction_time,
                       u.username as operator_name
                     FROM inventory_transactions t
                     LEFT JOIN materials m ON t.material_code = m.material_code
                     LEFT JOIN users u ON t.operator_id = u.user_id
                     ORDER BY t.transaction_time DESC
                     LIMIT 10`,
                    [],
                    (err, recentTransactions) => {
                      if (err) {
                        return res.status(500).json({ success: false, message: '查询流水记录失败' });
                      }
                      dashboardData.recentTransactions = recentTransactions;

                      // 返回完整的看板数据
                      res.json({
                        success: true,
                        data: dashboardData
                      });
                    }
                  );
                }
              );
            }
          );
        }
      );
    }
  );
};

// 获取物料库存趋势（用于图表）
exports.getInventoryTrend = (req, res) => {
  const { material_code, days = 30 } = req.query;

  db.all(
    `SELECT 
       DATE(transaction_time) as date,
       SUM(CASE WHEN transaction_type = 'in' THEN quantity ELSE -quantity END) as net_change
     FROM inventory_transactions
     WHERE material_code = ?
       AND DATE(transaction_time) >= DATE('now', '-' || ? || ' days')
     GROUP BY DATE(transaction_time)
     ORDER BY date`,
    [material_code, days],
    (err, trend) => {
      if (err) {
        return res.status(500).json({ success: false, message: '查询失败' });
      }
      res.json({ success: true, data: trend });
    }
  );
};

// 获取 MRP 缺料汇总
exports.getShortageReport = (req, res) => {
  db.all(
    `SELECT 
       r.material_code,
       m.material_name,
       m.unit,
       SUM(r.net_requirement) as total_shortage,
       COUNT(DISTINCT r.project_code) as affected_projects,
       MIN(r.delivery_date) as earliest_required_date,
       MIN(r.suggested_order_date) as suggested_order_date
     FROM mrp_results r
     LEFT JOIN materials m ON r.material_code = m.material_code
     WHERE r.net_requirement > 0
     GROUP BY r.material_code
     ORDER BY total_shortage DESC`,
    [],
    (err, report) => {
      if (err) {
        return res.status(500).json({ success: false, message: '查询失败' });
      }
      res.json({ success: true, data: report });
    }
  );
};

module.exports = exports;

