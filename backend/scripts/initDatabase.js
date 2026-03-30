require('dotenv').config();
const db = require('../config/database');
const bcrypt = require('bcryptjs');

// 数据库初始化脚本
const initDatabase = () => {
  console.log('🚀 开始初始化数据库...');

  // 1. 用户表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL CHECK(role IN ('admin', 'planner', 'warehouse')),
      real_name VARCHAR(100),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      is_active INTEGER DEFAULT 1
    )
  `, (err) => {
    if (err) console.error('创建用户表失败:', err);
    else console.log('✅ 用户表创建成功');
  });

  // 2. 物料主数据表
  db.run(`
    CREATE TABLE IF NOT EXISTS materials (
      material_code VARCHAR(50) PRIMARY KEY,
      material_name VARCHAR(200) NOT NULL,
      model VARCHAR(100),
      specification TEXT,
      unit VARCHAR(20) DEFAULT '个',
      safety_stock DECIMAL(10,2) DEFAULT 0,
      lead_time INTEGER DEFAULT 0 COMMENT '提前期(天)',
      current_stock DECIMAL(10,2) DEFAULT 0 COMMENT '当前可用库存',
      unit_price DECIMAL(10,2),
      category VARCHAR(50),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('创建物料表失败:', err);
    else console.log('✅ 物料主数据表创建成功');
  });

  // 3. 标准BOM表
  db.run(`
    CREATE TABLE IF NOT EXISTS bom (
      bom_id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_code VARCHAR(50) NOT NULL COMMENT '父项编码',
      child_code VARCHAR(50) NOT NULL COMMENT '子项编码',
      quantity DECIMAL(10,4) NOT NULL COMMENT '单机用量',
      level INTEGER DEFAULT 1 COMMENT 'BOM层级',
      version VARCHAR(20) DEFAULT 'V1.0',
      is_active INTEGER DEFAULT 1 COMMENT '是否生效',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_code) REFERENCES materials(material_code),
      FOREIGN KEY (child_code) REFERENCES materials(material_code),
      UNIQUE(parent_code, child_code, version)
    )
  `, (err) => {
    if (err) console.error('创建BOM表失败:', err);
    else console.log('✅ 标准BOM表创建成功');
  });

  // 4. 需求订单表
  db.run(`
    CREATE TABLE IF NOT EXISTS demand_orders (
      order_id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_code VARCHAR(50) NOT NULL COMMENT '项目编号',
      material_code VARCHAR(50) NOT NULL COMMENT '成品物料编码',
      demand_quantity DECIMAL(10,2) NOT NULL,
      delivery_date DATE NOT NULL COMMENT '交期',
      order_source VARCHAR(50) COMMENT '订单来源文件',
      status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'processing', 'completed')),
      confirmed_by INTEGER,
      confirmed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (material_code) REFERENCES materials(material_code),
      FOREIGN KEY (confirmed_by) REFERENCES users(user_id)
    )
  `, (err) => {
    if (err) console.error('创建需求订单表失败:', err);
    else console.log('✅ 需求订单表创建成功');
  });

  // 5. 采购在途表
  db.run(`
    CREATE TABLE IF NOT EXISTS purchase_orders (
      po_number VARCHAR(50) PRIMARY KEY,
      project_code VARCHAR(50),
      material_code VARCHAR(50) NOT NULL,
      purchase_quantity DECIMAL(10,2) NOT NULL,
      expected_date DATE NOT NULL COMMENT '预计到货日',
      supplier VARCHAR(200),
      status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'in_transit', 'received', 'cancelled')),
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (material_code) REFERENCES materials(material_code),
      FOREIGN KEY (created_by) REFERENCES users(user_id)
    )
  `, (err) => {
    if (err) console.error('创建采购在途表失败:', err);
    else console.log('✅ 采购在途表创建成功');
  });

  // 6. 出入库流水表
  db.run(`
    CREATE TABLE IF NOT EXISTS inventory_transactions (
      transaction_id INTEGER PRIMARY KEY AUTOINCREMENT,
      material_code VARCHAR(50) NOT NULL,
      transaction_type VARCHAR(20) NOT NULL CHECK(transaction_type IN ('in', 'out')),
      quantity DECIMAL(10,2) NOT NULL,
      related_order VARCHAR(50) COMMENT '关联单号',
      project_code VARCHAR(50),
      operator_id INTEGER,
      remark TEXT,
      transaction_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (material_code) REFERENCES materials(material_code),
      FOREIGN KEY (operator_id) REFERENCES users(user_id)
    )
  `, (err) => {
    if (err) console.error('创建出入库流水表失败:', err);
    else console.log('✅ 出入库流水表创建成功');
  });

  // 7. MRP运算结果表
  db.run(`
    CREATE TABLE IF NOT EXISTS mrp_results (
      result_id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_code VARCHAR(50),
      material_code VARCHAR(50) NOT NULL,
      gross_requirement DECIMAL(10,2) COMMENT '毛需求',
      available_stock DECIMAL(10,2) COMMENT '可用库存',
      in_transit DECIMAL(10,2) COMMENT '在途数量',
      net_requirement DECIMAL(10,2) COMMENT '净需求',
      suggested_order_date DATE COMMENT '建议下单日',
      delivery_date DATE COMMENT '需求日期',
      calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (material_code) REFERENCES materials(material_code)
    )
  `, (err) => {
    if (err) console.error('创建MRP结果表失败:', err);
    else console.log('✅ MRP运算结果表创建成功');
  });

  // 插入默认管理员账号
  setTimeout(() => {
    const defaultPassword = bcrypt.hashSync('admin123', 10);
    db.run(`
      INSERT OR IGNORE INTO users (username, password, role, real_name) 
      VALUES ('admin', ?, 'admin', '系统管理员')
    `, [defaultPassword], (err) => {
      if (err) console.error('创建默认管理员失败:', err);
      else console.log('✅ 默认管理员账号创建成功 (用户名: admin, 密码: admin123)');
    });
  }, 1000);

  console.log('🎉 数据库初始化完成！');
};

initDatabase();

// 优雅关闭
process.on('SIGINT', () => {
  db.close(() => {
    console.log('数据库连接已关闭');
    process.exit(0);
  });
});

