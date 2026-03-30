#!/bin/bash

echo "======================================"
echo "  MRP 系统 - 启动脚本"
echo "======================================"

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null
then
    echo "❌ 错误: 未检测到 Node.js，请先安装 Node.js"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"
echo "✅ npm 版本: $(npm -v)"
echo ""

# 安装后端依赖
echo "📦 正在安装后端依赖..."
cd backend
if [ ! -d "node_modules" ]; then
    npm install
else
    echo "✅ 后端依赖已安装"
fi

# 安装前端依赖
echo ""
echo "📦 正在安装前端依赖..."
cd ../frontend
if [ ! -d "node_modules" ]; then
    npm install
else
    echo "✅ 前端依赖已安装"
fi

echo ""
echo "======================================"
echo "  🚀 启动服务"
echo "======================================"

# 启动后端服务（后台运行）
echo "启动后端服务..."
cd ../backend
npm start &
BACKEND_PID=$!
echo "✅ 后端服务已启动 (PID: $BACKEND_PID)"
echo "   访问地址: http://localhost:3000"

# 等待后端启动
sleep 3

# 启动前端服务
echo ""
echo "启动前端服务..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!
echo "✅ 前端服务已启动 (PID: $FRONTEND_PID)"
echo "   访问地址: http://localhost:5173"

echo ""
echo "======================================"
echo "  ✨ MRP 系统已成功启动！"
echo "======================================"
echo ""
echo "📍 前端地址: http://localhost:5173"
echo "📍 后端地址: http://localhost:3000"
echo ""
echo "👤 默认管理员账号:"
echo "   用户名: admin"
echo "   密码: admin123"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

# 等待用户中断
wait

