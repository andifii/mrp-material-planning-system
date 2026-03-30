<template>
  <el-container class="main-layout">
    <!-- 侧边栏 - 增强版 -->
    <el-aside :width="isCollapse ? '64px' : '240px'" class="sidebar-enhanced">
      <!-- Logo区域 -->
      <div class="logo-wrapper" :class="{ collapsed: isCollapse }">
        <div class="logo-icon">
          <el-icon :size="32"><Box /></el-icon>
          <div class="logo-glow"></div>
        </div>
        <transition name="fade-slide">
          <div v-if="!isCollapse" class="logo-text">
            <h2>MRP System</h2>
            <p>物料需求计划</p>
          </div>
        </transition>
      </div>

      <!-- 导航菜单 -->
      <el-scrollbar class="menu-scrollbar">
        <el-menu
          :default-active="activeMenu"
          :collapse="isCollapse"
          :router="true"
          class="sidebar-menu"
        >
          <el-menu-item
            v-for="(item, index) in menuList"
            :key="item.path"
            :index="item.path"
            class="menu-item-enhanced"
            :style="{ animationDelay: `${index * 0.05}s` }"
          >
            <div class="menu-icon-wrapper">
              <el-icon class="menu-icon"><component :is="item.meta.icon" /></el-icon>
              <div class="icon-bg"></div>
            </div>
            <template #title>
              <span class="menu-title">{{ item.meta.title }}</span>
            </template>
          </el-menu-item>
        </el-menu>
      </el-scrollbar>

      <!-- 侧边栏底部装饰 -->
      <div class="sidebar-decoration">
        <svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">
          <path fill="rgba(102, 126, 234, 0.1)" d="M0,50 Q50,20 100,50 T200,50 L200,100 L0,100 Z" />
        </svg>
      </div>
    </el-aside>

    <el-container class="right-container">
      <!-- 顶部导航栏 - 增强版 -->
      <el-header class="header-enhanced">
        <div class="header-left">
          <!-- 折叠按钮 -->
          <div class="collapse-btn" @click="toggleCollapse">
            <transition name="rotate-fade" mode="out-in">
              <el-icon :key="isCollapse" class="collapse-icon">
                <Expand v-if="isCollapse" />
                <Fold v-else />
              </el-icon>
            </transition>
            <div class="collapse-ripple"></div>
          </div>

          <!-- 面包屑导航 -->
          <el-breadcrumb separator="/" class="breadcrumb">
            <transition-group name="breadcrumb-fade">
              <el-breadcrumb-item v-for="item in breadcrumbList" :key="item.path">
                {{ item.meta?.title }}
              </el-breadcrumb-item>
            </transition-group>
          </el-breadcrumb>
        </div>

        <div class="header-right">
          <!-- 实时时间 -->
          <div class="current-time">
            <el-icon><Clock /></el-icon>
            <span>{{ currentTime }}</span>
          </div>

          <!-- 通知中心 -->
          <div class="notification-btn">
            <el-badge :value="3" :max="99">
              <el-icon :size="20"><Bell /></el-icon>
            </el-badge>
          </div>

          <!-- 用户信息下拉 -->
          <el-dropdown @command="handleCommand" class="user-dropdown">
            <div class="user-info-enhanced">
              <el-avatar :size="38" class="user-avatar">
                <el-icon><UserFilled /></el-icon>
              </el-avatar>
              <transition name="fade-slide">
                <div v-if="!isCollapse" class="user-details">
                  <span class="username">{{ userStore.userName }}</span>
                  <span class="role-badge">{{ roleLabel }}</span>
                </div>
              </transition>
              <el-icon class="dropdown-arrow"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu class="user-dropdown-menu">
                <el-dropdown-item disabled class="user-info-item">
                  <div class="dropdown-user-info">
                    <el-avatar :size="48">
                      <el-icon><UserFilled /></el-icon>
                    </el-avatar>
                    <div class="user-text">
                      <strong>{{ userStore.user?.username }}</strong>
                      <span>{{ roleLabel }}</span>
                    </div>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item divided command="logout" class="logout-item">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- 主内容区域 -->
      <el-main class="main-content-enhanced">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" :key="route.path" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessageBox } from 'element-plus'
import {
  Box, Expand, Fold, Clock, Bell, UserFilled, ArrowDown, SwitchButton
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const isCollapse = ref(false)
const currentTime = ref('')

// 更新时间
const updateTime = () => {
  const now = new Date()
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  currentTime.value = `${hours}:${minutes}:${seconds}`
}

let timeTimer = null

onMounted(() => {
  updateTime()
  timeTimer = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timeTimer) clearInterval(timeTimer)
})

const roleLabel = computed(() => {
  const roles = {
    admin: '管理员',
    planner: '计划专员',
    warehouse: '库管员'
  }
  return roles[userStore.userRole] || ''
})

const activeMenu = computed(() => route.path)

// 面包屑导航
const breadcrumbList = computed(() => {
  const matched = route.matched.filter(item => item.meta && item.meta.title)
  return matched.length > 0 ? matched : [{ meta: { title: '首页' } }]
})

// 根据用户角色过滤菜单
const menuList = computed(() => {
  const allRoutes = router.getRoutes()
  const mainRoute = allRoutes.find(r => r.path === '/')

  if (!mainRoute || !mainRoute.children) return []

  return mainRoute.children.filter(route => {
    if (!route.meta || !route.meta.title) return false

    // 检查角色权限
    if (route.meta.roles && route.meta.roles.length > 0) {
      return route.meta.roles.includes(userStore.userRole)
    }

    return true
  })
})

const toggleCollapse = () => {
  isCollapse.value = !isCollapse.value
}

const handleCommand = (command) => {
  if (command === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      customClass: 'logout-confirm-box'
    }).then(() => {
      userStore.logout()
    })
  }
}
</script>

<style lang="scss" scoped>
/* ============================================
   主布局容器
   ============================================ */
.main-layout {
  height: 100vh;
  overflow: hidden;
}

/* ============================================
   侧边栏增强样式
   ============================================ */
.sidebar-enhanced {
  position: relative;
  background: linear-gradient(180deg, #2c3e50 0%, #1a252f 100%);
  transition: all 0.4s var(--ease-smooth);
  overflow: hidden;
  box-shadow: 4px 0 24px rgba(0, 0, 0, 0.12);
  z-index: 100;

  // Logo区域
  .logo-wrapper {
    height: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 0 20px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    position: relative;
    overflow: hidden;

    &.collapsed {
      padding: 0;
      justify-content: center;
    }

    .logo-icon {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;

      .el-icon {
        color: #fff;
        position: relative;
        z-index: 2;
        animation: float 3s ease-in-out infinite;
      }

      .logo-glow {
        position: absolute;
        width: 50px;
        height: 50px;
        background: radial-gradient(circle, rgba(102, 126, 234, 0.4), transparent);
        border-radius: 50%;
        animation: pulse 2s ease-in-out infinite;
      }
    }

    .logo-text {
      color: #fff;

      h2 {
        margin: 0;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: 1px;
        background: linear-gradient(135deg, #fff, #818cf8);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }

      p {
        margin: 2px 0 0;
        font-size: 11px;
        color: rgba(255, 255, 255, 0.6);
        letter-spacing: 2px;
      }
    }
  }

  // 菜单滚动区域
  .menu-scrollbar {
    height: calc(100vh - 180px);

    :deep(.el-scrollbar__wrap) {
      overflow-x: hidden;
    }
  }

  // 菜单样式
  .sidebar-menu {
    background: transparent;
    border: none;
    padding: 16px 8px;

    :deep(.el-menu-item) {
      margin-bottom: 8px;
      border-radius: var(--radius-lg);
      transition: all 0.3s var(--ease-spring);
      position: relative;
      overflow: hidden;
      color: rgba(255, 255, 255, 0.7);

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 4px;
        background: var(--primary-gradient);
        transform: scaleY(0);
        transition: transform 0.3s var(--ease-spring);
      }

      &:hover {
        background: rgba(102, 126, 234, 0.15);
        color: #fff;
        transform: translateX(8px);

        .menu-icon-wrapper {
          .icon-bg {
            transform: scale(1);
            opacity: 1;
          }
        }
      }

      &.is-active {
        background: var(--primary-gradient);
        color: #fff;
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);

        &::before {
          transform: scaleY(1);
        }

        .menu-icon-wrapper {
          .menu-icon {
            transform: scale(1.1);
          }

          .icon-bg {
            transform: scale(1);
            opacity: 0.3;
          }
        }
      }
    }

    .menu-icon-wrapper {
      position: relative;
      display: inline-flex;
      margin-right: 12px;

      .menu-icon {
        font-size: 20px;
        position: relative;
        z-index: 2;
        transition: all 0.3s var(--ease-spring);
      }

      .icon-bg {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) scale(0);
        width: 36px;
        height: 36px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        opacity: 0;
        transition: all 0.3s var(--ease-spring);
      }
    }

    .menu-title {
      font-weight: 500;
      font-size: 14px;
      letter-spacing: 0.5px;
    }

    &.el-menu--collapse {
      :deep(.el-menu-item) {
        justify-content: center;
        padding: 0 !important;

        &:hover {
          transform: scale(1.05);
        }
      }
    }
  }

  // 底部装饰
  .sidebar-decoration {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 100px;
    pointer-events: none;
    opacity: 0.5;

    svg {
      width: 100%;
      height: 100%;
    }
  }
}

/* ============================================
   右侧容器
   ============================================ */
.right-container {
  background: var(--bg-secondary);
}

/* ============================================
   顶部导航栏增强样式
   ============================================ */
.header-enhanced {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--bg-primary);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  padding: 0 24px;
  height: 64px;
  position: relative;
  z-index: 99;

  .header-left {
    display: flex;
    align-items: center;
    gap: 24px;

    // 折叠按钮
    .collapse-btn {
      position: relative;
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: all 0.3s var(--ease-spring);

      .collapse-icon {
        font-size: 22px;
        color: var(--text-secondary);
        transition: all 0.3s var(--ease-smooth);
      }

      .collapse-ripple {
        position: absolute;
        width: 100%;
        height: 100%;
        border-radius: var(--radius-md);
        background: var(--primary-color);
        opacity: 0;
        transition: all 0.4s var(--ease-smooth);
      }

      &:hover {
        background: rgba(102, 126, 234, 0.1);

        .collapse-icon {
          color: var(--primary-color);
          transform: scale(1.1);
        }
      }

      &:active {
        .collapse-ripple {
          opacity: 0.3;
          transform: scale(1.2);
        }
      }
    }

    // 面包屑
    .breadcrumb {
      :deep(.el-breadcrumb__item) {
        .el-breadcrumb__inner {
          color: var(--text-secondary);
          font-weight: 500;
          transition: all 0.3s var(--ease-smooth);

          &:hover {
            color: var(--primary-color);
          }
        }

        &:last-child {
          .el-breadcrumb__inner {
            color: var(--text-primary);
            font-weight: 600;
          }
        }
      }
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 20px;

    // 实时时间
    .current-time {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: var(--bg-secondary);
      border-radius: var(--radius-full);
      color: var(--text-secondary);
      font-weight: 500;
      font-size: 13px;

      .el-icon {
        font-size: 16px;
        color: var(--primary-color);
      }
    }

    // 通知按钮
    .notification-btn {
      position: relative;
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: all 0.3s var(--ease-spring);

      .el-icon {
        color: var(--text-secondary);
        transition: all 0.3s var(--ease-smooth);
      }

      &:hover {
        background: rgba(102, 126, 234, 0.1);

        .el-icon {
          color: var(--primary-color);
          animation: shake 0.5s;
        }
      }

      :deep(.el-badge__content) {
        animation: pulse 2s infinite;
      }
    }

    // 用户信息下拉
    .user-dropdown {
      cursor: pointer;
    }

    .user-info-enhanced {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 6px 12px 6px 6px;
      border-radius: var(--radius-full);
      transition: all 0.3s var(--ease-smooth);

      &:hover {
        background: var(--bg-secondary);

        .user-avatar {
          transform: scale(1.05);
        }

        .dropdown-arrow {
          transform: rotate(180deg);
        }
      }

      .user-avatar {
        background: var(--primary-gradient);
        transition: all 0.3s var(--ease-spring);
        box-shadow: 0 4px 8px rgba(102, 126, 234, 0.3);
      }

      .user-details {
        display: flex;
        flex-direction: column;
        align-items: flex-start;

        .username {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-primary);
          line-height: 1.4;
        }

        .role-badge {
          padding: 2px 10px;
          background: var(--primary-gradient);
          color: white;
          border-radius: var(--radius-full);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.5px;
        }
      }

      .dropdown-arrow {
        color: var(--text-tertiary);
        transition: transform 0.3s var(--ease-smooth);
      }
    }
  }
}

/* ============================================
   主内容区域
   ============================================ */
.main-content-enhanced {
  background: transparent;
  padding: 0;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 10px;
  }

  &::-webkit-scrollbar-track {
    background: var(--bg-secondary);
  }

  &::-webkit-scrollbar-thumb {
    background: var(--border-color);
    border-radius: var(--radius-full);

    &:hover {
      background: var(--text-tertiary);
    }
  }
}

/* ============================================
   动画定义
   ============================================ */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s var(--ease-smooth);
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(-10px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(10px);
}

.rotate-fade-enter-active,
.rotate-fade-leave-active {
  transition: all 0.3s var(--ease-smooth);
}

.rotate-fade-enter-from,
.rotate-fade-leave-to {
  opacity: 0;
  transform: rotate(90deg);
}

.breadcrumb-fade-enter-active,
.breadcrumb-fade-leave-active {
  transition: all 0.3s var(--ease-smooth);
}

.breadcrumb-fade-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

.breadcrumb-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

.fade-transform-enter-active {
  transition: all 0.4s var(--ease-smooth);
}

.fade-transform-leave-active {
  transition: all 0.3s var(--ease-smooth);
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

/* ============================================
   下拉菜单美化
   ============================================ */
:deep(.user-dropdown-menu) {
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  border: 1px solid var(--border-color);
  padding: 8px;

  .user-info-item {
    padding: 12px;

    .dropdown-user-info {
      display: flex;
      align-items: center;
      gap: 12px;

      .user-text {
        display: flex;
        flex-direction: column;

        strong {
          font-size: 15px;
          color: var(--text-primary);
        }

        span {
          font-size: 12px;
          color: var(--text-tertiary);
          margin-top: 2px;
        }
      }
    }
  }

  .logout-item {
    color: var(--danger-color);
    border-radius: var(--radius-md);
    transition: all 0.3s var(--ease-smooth);

    &:hover {
      background: rgba(239, 68, 68, 0.1);
    }

    .el-icon {
      margin-right: 8px;
    }
  }
}

/* ============================================
   响应式优化
   ============================================ */
@media screen and (max-width: 768px) {
  .header-enhanced {
    padding: 0 16px;

    .current-time {
      display: none;
    }

    .user-details {
      display: none !important;
    }
  }
}
</style>

