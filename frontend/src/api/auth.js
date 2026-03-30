import request from '@/utils/request'

// 登录
export const login = (username, password) => {
  return request({
    url: '/auth/login',
    method: 'post',
    data: { username, password }
  })
}

// 获取当前用户信息
export const getCurrentUser = () => {
  return request({
    url: '/auth/me',
    method: 'get'
  })
}

// 获取用户列表
export const getUserList = () => {
  return request({
    url: '/auth/users',
    method: 'get'
  })
}

// 创建用户
export const createUser = (data) => {
  return request({
    url: '/auth/users',
    method: 'post',
    data
  })
}

// 更新用户状态
export const updateUserStatus = (userId, is_active) => {
  return request({
    url: `/auth/users/${userId}/status`,
    method: 'patch',
    data: { is_active }
  })
}

