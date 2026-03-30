require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/materials', require('./routes/materials'));
app.use('/api/bom', require('./routes/bom'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/mrp', require('./routes/mrp'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/purchase', require('./routes/purchase'));
app.use('/api/dashboard', require('./routes/dashboard'));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'MRP System API is running' });
});

// 404 处理
app.use((req, res) => {
  res.status(404).json({ success: false, message: '接口不存在' });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ 
    success: false, 
    message: '服务器内部错误', 
    error: process.env.NODE_ENV === 'development' ? err.message : undefined 
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║                                                ║
║       🚀 MRP 系统后端服务已启动                 ║
║                                                ║
║       服务地址: http://localhost:${PORT}        ║
║       API 文档: http://localhost:${PORT}/api   ║
║       健康检查: http://localhost:${PORT}/health ║
║                                                ║
╚════════════════════════════════════════════════╝
  `);
});

module.exports = app;

