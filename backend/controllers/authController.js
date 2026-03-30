const db = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 用户登录
exports.login = (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: '用户名和密码不能为空' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ? AND is_active = 1',
    [username],
    (err, user) => {
      if (err) {
        return res.status(500).json({ success: false, message: '数据库错误', error: err.message });
      }

      if (!user) {
        return res.status(401).json({ success: false, message: '用户名或密码错误' });
      }

      // 验证密码
      bcrypt.compare(password, user.password, (err, isMatch) => {
        if (err || !isMatch) {
          return res.status(401).json({ success: false, message: '用户名或密码错误' });
        }

        // 生成 JWT
        const token = jwt.sign(
          { userId: user.user_id, username: user.username, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );

        res.json({
          success: true,
          message: '登录成功',
          data: {
            token,
            user: {
              userId: user.user_id,
              username: user.username,
              role: user.role,
              realName: user.real_name
            }
          }
        });
      });
    }
  );
};

// 获取当前用户信息
exports.getCurrentUser = (req, res) => {
  db.get(
    'SELECT user_id, username, role, real_name, created_at FROM users WHERE user_id = ?',
    [req.user.userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ success: false, message: '数据库错误' });
      }
      res.json({ success: true, data: user });
    }
  );
};

// 创建用户（仅管理员）
exports.createUser = (req, res) => {
  const { username, password, role, real_name } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ success: false, message: '用户名、密码和角色不能为空' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, password, role, real_name) VALUES (?, ?, ?, ?)',
    [username, hashedPassword, role, real_name],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ success: false, message: '用户名已存在' });
        }
        return res.status(500).json({ success: false, message: '创建用户失败', error: err.message });
      }
      res.json({ success: true, message: '用户创建成功', data: { userId: this.lastID } });
    }
  );
};

// 获取用户列表（仅管理员）
exports.getUserList = (req, res) => {
  db.all(
    'SELECT user_id, username, role, real_name, created_at, is_active FROM users ORDER BY created_at DESC',
    [],
    (err, users) => {
      if (err) {
        return res.status(500).json({ success: false, message: '数据库错误' });
      }
      res.json({ success: true, data: users });
    }
  );
};

// 更新用户状态
exports.updateUserStatus = (req, res) => {
  const { userId } = req.params;
  const { is_active } = req.body;

  db.run(
    'UPDATE users SET is_active = ? WHERE user_id = ?',
    [is_active, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ success: false, message: '更新失败' });
      }
      res.json({ success: true, message: '用户状态更新成功' });
    }
  );
};

