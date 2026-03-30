import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '数据看板', icon: 'DataLine' }
      },
      {
        path: 'materials',
        name: 'Materials',
        component: () => import('@/views/Materials.vue'),
        meta: { title: '物料管理', icon: 'Box', roles: ['admin'] }
      },
      {
        path: 'bom',
        name: 'BOM',
        component: () => import('@/views/BOM.vue'),
        meta: { title: 'BOM管理', icon: 'Connection', roles: ['admin'] }
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('@/views/Orders.vue'),
        meta: { title: '订单管理', icon: 'Document', roles: ['planner', 'admin'] }
      },
      {
        path: 'mrp',
        name: 'MRP',
        component: () => import('@/views/MRP.vue'),
        meta: { title: 'MRP计算', icon: 'Histogram', roles: ['planner', 'admin'] }
      },
      {
        path: 'inventory',
        name: 'Inventory',
        component: () => import('@/views/Inventory.vue'),
        meta: { title: '库存管理', icon: 'Grid', roles: ['warehouse', 'admin'] }
      },
      {
        path: 'purchase',
        name: 'Purchase',
        component: () => import('@/views/Purchase.vue'),
        meta: { title: '采购管理', icon: 'ShoppingCart', roles: ['planner', 'admin'] }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/Users.vue'),
        meta: { title: '用户管理', icon: 'User', roles: ['admin'] }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()

  // 设置页面标题
  document.title = to.meta.title ? `${to.meta.title} - MRP系统` : 'MRP系统'

  // 检查是否需要登录
  if (to.meta.requiresAuth !== false) {
    if (!userStore.isLogin) {
      // 静默重定向到登录页，不显示错误消息
      if (to.path !== '/login') {
        next('/login')
      } else {
        next()
      }
      return
    }

    // 检查角色权限
    if (to.meta.roles && to.meta.roles.length > 0) {
      if (!to.meta.roles.includes(userStore.userRole)) {
        ElMessage.warning('您没有权限访问该页面')
        next(from.path || '/dashboard')
        return
      }
    }
  } else {
    // 已登录用户访问登录页，跳转到首页
    if (to.path === '/login' && userStore.isLogin) {
      next('/dashboard')
      return
    }
  }

  next()
})

export default router

