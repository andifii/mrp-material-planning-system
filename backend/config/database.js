const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || './database/mrp.db';
const dbDir = path.dirname(DB_PATH);

// 确保数据库目录存在
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// 创建数据库连接
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('✅ 已连接到 SQLite 数据库');
    initializeDatabase();
  }
});

// 启用外键约束
db.run('PRAGMA foreign_keys = ON');

// 初始化数据库
function initializeDatabase() {
  db.serialize(() => {
    // 1. 用户表
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        real_name TEXT,
        role TEXT NOT NULL DEFAULT 'planner',
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. 物料主数据表
    db.run(`
      CREATE TABLE IF NOT EXISTS materials (
        material_code TEXT PRIMARY KEY,
        material_name TEXT NOT NULL,
        model TEXT,
        specification TEXT,
        unit TEXT DEFAULT '个',
        safety_stock REAL DEFAULT 0,
        current_stock REAL DEFAULT 0,
        lead_time INTEGER DEFAULT 0,
        unit_price REAL DEFAULT 0,
        category TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. BOM 表
    db.run(`
      CREATE TABLE IF NOT EXISTS bom (
        bom_id INTEGER PRIMARY KEY AUTOINCREMENT,
        parent_code TEXT NOT NULL,
        child_code TEXT NOT NULL,
        quantity REAL NOT NULL DEFAULT 1,
        level INTEGER DEFAULT 1,
        version TEXT DEFAULT 'V1.0',
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 4. 需求订单表
    db.run(`
      CREATE TABLE IF NOT EXISTS demand_orders (
        order_id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_code TEXT NOT NULL,
        material_code TEXT NOT NULL,
        demand_quantity REAL NOT NULL,
        delivery_date DATE,
        status TEXT DEFAULT 'pending',
        order_source TEXT,
        confirmed_by INTEGER,
        confirmed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 5. 采购订单表
    db.run(`
      CREATE TABLE IF NOT EXISTS purchase_orders (
        po_number TEXT PRIMARY KEY,
        project_code TEXT,
        material_code TEXT NOT NULL,
        purchase_quantity REAL NOT NULL,
        expected_date DATE,
        supplier TEXT,
        status TEXT DEFAULT 'pending',
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 6. 出入库流水表
    db.run(`
      CREATE TABLE IF NOT EXISTS inventory_transactions (
        transaction_id INTEGER PRIMARY KEY AUTOINCREMENT,
        material_code TEXT NOT NULL,
        transaction_type TEXT NOT NULL,
        quantity REAL NOT NULL,
        related_order TEXT,
        project_code TEXT,
        operator_id INTEGER,
        remark TEXT,
        transaction_time DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 7. MRP 计算结果表
    db.run(`
      CREATE TABLE IF NOT EXISTS mrp_results (
        result_id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_code TEXT NOT NULL,
        material_code TEXT NOT NULL,
        gross_requirement REAL DEFAULT 0,
        available_stock REAL DEFAULT 0,
        in_transit REAL DEFAULT 0,
        net_requirement REAL DEFAULT 0,
        suggested_order_date DATE,
        delivery_date DATE,
        calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) {
        console.error('❌ 创建表失败:', err.message);
      } else {
        console.log('✅ 数据库表初始化完成');
        // 初始化完成后，创建默认管理员账号
        setTimeout(createDefaultAdmin, 100);
      }
    });
  });
}

// 创建默认管理员账号
function createDefaultAdmin() {
  db.get('SELECT * FROM users WHERE username = ?', ['admin'], (err, row) => {
    if (err) {
      console.error('查询管理员账号失败:', err.message);
      return;
    }

    if (!row) {
      const hashedPassword = bcrypt.hashSync('admin123', 10);
      db.run(
        'INSERT INTO users (username, password, real_name, role) VALUES (?, ?, ?, ?)',
        ['admin', hashedPassword, '系统管理员', 'admin'],
        (err) => {
          if (err) {
            console.error('创建默认管理员失败:', err.message);
          } else {
            console.log('✅ 默认管理员账号已创建 (用户名: admin, 密码: admin123)');
          }
        }
      );
    }
  });
}

module.exports = db;

