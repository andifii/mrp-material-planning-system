const db = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const xlsx = require('xlsx');

// 文件上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_PATH || './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.docx', '.doc', '.xlsx', '.xls'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件格式'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
}).single('file');

// 上传并解析订单文件
exports.uploadOrder = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: '请上传文件' });
    }

    try {
      const filePath = req.file.path;
      const ext = path.extname(req.file.originalname).toLowerCase();
      let parsedData = [];

      // 根据文件类型解析
      if (ext === '.pdf') {
        parsedData = await parsePDF(filePath);
      } else if (['.docx', '.doc'].includes(ext)) {
        parsedData = await parseWord(filePath);
      } else if (['.xlsx', '.xls'].includes(ext)) {
        parsedData = await parseExcel(filePath);
      }

      res.json({
        success: true,
        message: '文件上传成功，请确认解析结果',
        data: {
          fileName: req.file.originalname,
          filePath: req.file.path,
          parsedData,
          needConfirm: true
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: '文件解析失败', error: error.message });
    }
  });
};

// 解析 PDF
async function parsePDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdf(dataBuffer);
  
  // 简单的文本提取和模式匹配（实际项目中需要更复杂的 NLP 处理）
  const lines = data.text.split('\n');
  const orders = [];
  
  lines.forEach(line => {
    // 匹配物料编码、数量等模式（示例正则）
    const match = line.match(/([A-Z0-9-]+)\s+(\d+)\s+([\d-]+)/);
    if (match) {
      orders.push({
        material_code: match[1],
        quantity: parseInt(match[2]),
        delivery_date: match[3]
      });
    }
  });
  
  return orders;
}

// 解析 Word
async function parseWord(filePath) {
  const result = await mammoth.extractRawText({ path: filePath });
  const lines = result.value.split('\n');
  const orders = [];
  
  lines.forEach(line => {
    const match = line.match(/([A-Z0-9-]+)\s+(\d+)\s+([\d-]+)/);
    if (match) {
      orders.push({
        material_code: match[1],
        quantity: parseInt(match[2]),
        delivery_date: match[3]
      });
    }
  });
  
  return orders;
}

// 解析 Excel
async function parseExcel(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(sheet);
  
  // 将 Excel 数据转换为标准格式
  return data.map(row => ({
    project_code: row['项目编号'] || row['project_code'] || '',
    material_code: row['物料编码'] || row['material_code'] || '',
    demand_quantity: row['需求数量'] || row['quantity'] || 0,
    delivery_date: row['交期'] || row['delivery_date'] || ''
  }));
}

// 确认订单数据
exports.confirmOrder = (req, res) => {
  const { orders, filePath } = req.body;

  if (!Array.isArray(orders) || orders.length === 0) {
    return res.status(400).json({ success: false, message: '订单数据不能为空' });
  }

  const stmt = db.prepare(
    `INSERT INTO demand_orders 
     (project_code, material_code, demand_quantity, delivery_date, order_source, status, confirmed_by, confirmed_at)
     VALUES (?, ?, ?, ?, ?, 'confirmed', ?, datetime('now'))`
  );

  let successCount = 0;
  const confirmedBy = req.user.userId;

  orders.forEach(order => {
    stmt.run([
      order.project_code,
      order.material_code,
      order.demand_quantity,
      order.delivery_date,
      filePath || 'manual',
      confirmedBy
    ], (err) => {
      if (!err) successCount++;
    });
  });

  stmt.finalize(() => {
    res.json({
      success: true,
      message: `订单确认成功，共 ${successCount} 条`,
      data: { successCount }
    });
  });
};

// 获取所有需求订单
exports.getAllOrders = (req, res) => {
  const { project_code, status } = req.query;
  let sql = `
    SELECT o.*, m.material_name, u.username as confirmed_by_name
    FROM demand_orders o
    LEFT JOIN materials m ON o.material_code = m.material_code
    LEFT JOIN users u ON o.confirmed_by = u.user_id
    WHERE 1=1
  `;
  const params = [];

  if (project_code) {
    sql += ' AND o.project_code = ?';
    params.push(project_code);
  }

  if (status) {
    sql += ' AND o.status = ?';
    params.push(status);
  }

  sql += ' ORDER BY o.delivery_date, o.created_at DESC';

  db.all(sql, params, (err, orders) => {
    if (err) {
      return res.status(500).json({ success: false, message: '查询失败', error: err.message });
    }
    res.json({ success: true, data: orders });
  });
};

// 删除订单
exports.deleteOrder = (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM demand_orders WHERE order_id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, message: '删除失败' });
    }
    res.json({ success: true, message: '订单删除成功' });
  });
};

