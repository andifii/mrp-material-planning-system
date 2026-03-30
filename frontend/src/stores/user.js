import { defineStore } from 'pinia'
import { login as loginApi, getCurrentUser } from '@/api/auth'
import router from '@/router'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: JSON.parse(localStorage.getItem('user') || 'null')
  }),

  getters: {
    isLogin: (state) => !!state.token,
    userRole: (state) => state.user?.role || '',
    userName: (state) => state.user?.realName || state.user?.username || '',
    isAdmin: (state) => state.user?.role === 'admin',
    isPlanner: (state) => state.user?.role === 'planner',
    isWarehouse: (state) => state.user?.role === 'warehouse'
  },

  actions: {
    // 登录
    async login(username, password) {
      try {
        const res = await loginApi(username, password)
        this.token = res.data.token
        this.user = res.data.user
        
        localStorage.setItem('token', this.token)
        localStorage.setItem('user', JSON.stringify(this.user))
        
        return res
      } catch (error) {
        throw error
      }
    },

    // 获取用户信息
    async getUserInfo() {
      try {
        const res = await getCurrentUser()
        this.user = res.data
        localStorage.setItem('user', JSON.stringify(this.user))
        return res
      } catch (error) {
        this.logout()
        throw error
      }
    },

    // 登出
    logout() {
      this.token = ''
      this.user = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      router.push('/login')
    }
  }
})

