@echo off
chcp 65001 >nul
echo ======================================
echo   MRP 系统 - 启动脚本
echo ======================================

REM 检查 Node.js 是否安装
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 未检测到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)

echo ✅ Node.js 已安装
node -v
npm -v
echo.

REM 安装后端依赖
echo 📦 正在安装后端依赖...
cd backend
if not exist "node_modules" (
    call npm install
) else (
    echo ✅ 后端依赖已安装
)

REM 安装前端依赖
echo.
echo 📦 正在安装前端依赖...
cd ..\frontend
if not exist "node_modules" (
    call npm install
) else (
    echo ✅ 前端依赖已安装
)

echo.
echo ======================================
echo   🚀 启动服务
echo ======================================

REM 启动后端服务
echo 启动后端服务...
cd ..\backend
start "MRP Backend" cmd /k "npm start"
timeout /t 3 >nul

REM 启动前端服务
echo 启动前端服务...
cd ..\frontend
start "MRP Frontend" cmd /k "npm run dev"

echo.
echo ======================================
echo   ✨ MRP 系统已成功启动！
echo ======================================
echo.
echo 📍 前端地址: http://localhost:5173
echo 📍 后端地址: http://localhost:3000
echo.
echo 👤 默认管理员账号:
echo    用户名: admin
echo    密码: admin123
echo.
echo 提示: 两个命令行窗口已打开，关闭窗口即停止服务
echo.
pause

