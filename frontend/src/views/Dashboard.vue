<template>
  <div class="dashboard-container">
    <!-- 粒子背景 -->
    <div class="particles-bg">
      <div v-for="i in 20" :key="i" class="particle" :style="getParticleStyle(i)"></div>
    </div>

    <!-- 页面标题 -->
    <div class="page-header">
      <h1 class="page-title">
        <span class="title-icon">📊</span>
        数据看板
        <span class="title-decoration"></span>
      </h1>
      <div class="page-subtitle">实时监控系统运行状态</div>
    </div>

    <!-- 系统统计卡片 - 增强版 -->
    <el-row :gutter="24" class="stats-row">
      <el-col
        :xs="12"
        :sm="6"
        v-for="(stat, index) in systemStats"
        :key="index"
        :style="{ animationDelay: `${index * 0.1}s` }"
      >
        <div
          class="stat-card-enhanced"
          :class="`stat-${index}`"
          @mouseenter="handleStatHover(index)"
          @mouseleave="handleStatLeave(index)"
        >
          <!-- 背景装饰 -->
          <div class="stat-bg-decoration">
            <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
              <path :fill="stat.color" opacity="0.1" d="M44.7,-76.4C58.8,-69.2,71.8,-59.1,79.6,-45.8C87.4,-32.6,90,-16.3,88.5,-0.9C87,14.6,81.4,29.2,72.8,41.3C64.2,53.4,52.6,62.9,39.4,69.8C26.2,76.7,11.5,81,-3.9,87.8C-19.3,94.6,-35.2,103.9,-48.6,97.2C-62,90.5,-72.9,67.8,-79.8,46.4C-86.7,25,-89.6,4.9,-87.2,-14.5C-84.8,-33.9,-77.1,-52.6,-64.8,-60.1C-52.5,-67.6,-35.6,-64,-20.3,-64.8C-5,-65.6,8.7,-70.8,22.3,-72.5C35.9,-74.2,49.5,-72.4,44.7,-76.4Z" transform="translate(100 100)" />
            </svg>
          </div>

          <!-- 图标容器 -->
          <div class="stat-icon-wrapper">
            <el-icon :size="48" class="stat-icon-enhanced">
              <component :is="stat.icon" />
            </el-icon>
            <div class="icon-pulse"></div>
          </div>

          <!-- 数值区域 -->
          <div class="stat-content">
            <div class="stat-value-enhanced" ref="statValues">{{ animatedValues[index] }}</div>
            <div class="stat-label-enhanced">{{ stat.label }}</div>
          </div>

          <!-- 趋势指示器 -->
          <div class="stat-trend" v-if="stat.trend">
            <el-icon :size="16">
              <component :is="stat.trend > 0 ? 'TrendCharts' : 'Bottom'" />
            </el-icon>
            <span>{{ Math.abs(stat.trend) }}%</span>
          </div>

          <!-- 闪光效果 -->
          <div class="stat-shine"></div>
        </div>
      </el-col>
    </el-row>

    <!-- 预警中心和履约中心 - 增强版 -->
    <el-row :gutter="24" class="alerts-row">
      <!-- 预警中心 -->
      <el-col :xs="24" :lg="12" class="fade-in-left">
        <el-card shadow="hover" class="alert-card danger-card">
          <template #header>
            <div class="card-header-enhanced">
              <div class="header-left">
                <div class="header-icon danger-icon">
                  <el-icon><Warning /></el-icon>
                </div>
                <div class="header-text">
                  <h3>预警中心</h3>
                  <span class="header-subtitle">低于安全库存</span>
                </div>
              </div>
              <el-badge :value="stockAlerts.length" :max="99" class="badge-enhanced">
                <div class="alert-indicator pulsing"></div>
              </el-badge>
            </div>
          </template>
          <div class="table-wrapper">
            <el-table :data="stockAlerts" max-height="320" class="enhanced-table">
              <el-table-column prop="material_code" label="物料编码" width="120" />
              <el-table-column prop="material_name" label="物料名称" show-overflow-tooltip />
              <el-table-column prop="current_stock" label="当前库存" width="90" align="right">
                <template #default="{ row }">
                  <span class="danger-text pulse-text">{{ row.current_stock }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="safety_stock" label="安全库存" width="90" align="right" />
              <el-table-column prop="suggested_quantity" label="建议补货" width="100" align="right">
                <template #default="{ row }">
                  <el-tag type="danger" effect="dark" round>+{{ row.suggested_quantity }}</el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-col>

      <!-- 履约中心 -->
      <el-col :xs="24" :lg="12" class="fade-in-right">
        <el-card shadow="hover" class="alert-card success-card">
          <template #header>
            <div class="card-header-enhanced">
              <div class="header-left">
                <div class="header-icon success-icon">
                  <el-icon><Van /></el-icon>
                </div>
                <div class="header-text">
                  <h3>履约中心</h3>
                  <span class="header-subtitle">近期到货提醒</span>
                </div>
              </div>
              <el-badge :value="upcomingDeliveries.length" :max="99" class="badge-enhanced" type="success">
                <div class="success-indicator"></div>
              </el-badge>
            </div>
          </template>
          <div class="table-wrapper">
            <el-table :data="upcomingDeliveries" max-height="320" class="enhanced-table">
              <el-table-column prop="expected_date" label="预计到货日" width="110">
                <template #default="{ row }">
                  <el-tag effect="plain" round>{{ row.expected_date }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="material_name" label="物料名称" show-overflow-tooltip />
              <el-table-column prop="purchase_quantity" label="到货数量" width="90" align="right">
                <template #default="{ row }">
                  <span class="success-text">{{ row.purchase_quantity }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="project_code" label="项目编号" width="100" />
              <el-table-column prop="status" label="状态" width="90">
                <template #default="{ row }">
                  <el-tag :type="getStatusType(row.status)" effect="dark" round size="small">
                    {{ getStatusText(row.status) }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 项目执行概况和最近操作 - 增强版 -->
    <el-row :gutter="24" class="bottom-row">
      <el-col :xs="24" :lg="16" class="fade-in-up">
        <el-card shadow="hover" class="project-card">
          <template #header>
            <div class="card-header-enhanced">
              <div class="header-left">
                <div class="header-icon info-icon">
                  <el-icon><DataAnalysis /></el-icon>
                </div>
                <div class="header-text">
                  <h3>项目执行概况</h3>
                  <span class="header-subtitle">实时齐套率监控</span>
                </div>
              </div>
            </div>
          </template>
          <div class="table-wrapper">
            <el-table :data="projectStats" class="enhanced-table project-table">
              <el-table-column prop="project_code" label="项目编号" width="150">
                <template #default="{ row }">
                  <div class="project-code-cell">
                    <span class="project-badge">{{ row.project_code }}</span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column prop="total_materials" label="物料总数" width="100" align="center" />
              <el-table-column prop="ready_materials" label="已齐套" width="100" align="center">
                <template #default="{ row }">
                  <span class="success-text font-bold">{{ row.ready_materials }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="shortage_materials" label="缺料" width="100" align="center">
                <template #default="{ row }">
                  <span class="danger-text font-bold">{{ row.shortage_materials }}</span>
                </template>
              </el-table-column>
              <el-table-column label="齐套率" min-width="200">
                <template #default="{ row }">
                  <div class="progress-wrapper">
                    <el-progress
                      :percentage="calculateKitRate(row)"
                      :color="getProgressColor(calculateKitRate(row))"
                      :stroke-width="12"
                      striped
                      striped-flow
                    >
                      <template #default="{ percentage }">
                        <span class="progress-text">{{ percentage }}%</span>
                      </template>
                    </el-progress>
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-col>

      <!-- 最近的出入库记录 - 时间轴美化 -->
      <el-col :xs="24" :lg="8" class="fade-in-up" style="animation-delay: 0.1s;">
        <el-card shadow="hover" class="timeline-card">
          <template #header>
            <div class="card-header-enhanced">
              <div class="header-left">
                <div class="header-icon warning-icon">
                  <el-icon><Clock /></el-icon>
                </div>
                <div class="header-text">
                  <h3>最近操作</h3>
                  <span class="header-subtitle">实时动态</span>
                </div>
              </div>
            </div>
          </template>
          <div class="timeline-wrapper">
            <el-timeline>
              <el-timeline-item
                v-for="(item, index) in recentTransactions"
                :key="item.transaction_id"
                :timestamp="item.transaction_time"
                placement="top"
                :hollow="index > 0"
                :color="item.transaction_type === 'in' ? '#10b981' : '#f59e0b'"
                class="timeline-item-enhanced"
              >
                <div class="timeline-content">
                  <el-tag
                    :type="item.transaction_type === 'in' ? 'success' : 'warning'"
                    effect="dark"
                    round
                    size="small"
                  >
                    {{ item.transaction_type === 'in' ? '📥 入库' : '📤 出库' }}
                  </el-tag>
                  <div class="timeline-text">
                    <strong>{{ item.material_name }}</strong>
                    <span class="quantity-badge">× {{ item.quantity }}</span>
                  </div>
                  <div class="timeline-operator">
                    <el-icon><User /></el-icon>
                    {{ item.operator_name }}
                  </div>
                </div>
              </el-timeline-item>
            </el-timeline>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { getDashboard } from '@/api/dashboard'
import { ElMessage } from 'element-plus'
import {
  Box, Warning, Folder, ShoppingCart, TrendCharts, Bottom,
  DataAnalysis, Clock, User, Van
} from '@element-plus/icons-vue'

const loading = ref(false)
const stockAlerts = ref([])
const upcomingDeliveries = ref([])
const projectStats = ref([])
const recentTransactions = ref([])
const animatedValues = ref([0, 0, 0, 0])
const hoveredIndex = ref(-1)

const systemStats = computed(() => {
  const stats = dashboardData.systemStats || {}
  return [
    {
      icon: Box,
      label: '物料总数',
      value: stats.total_materials || 0,
      color: '#667eea',
      trend: 5
    },
    {
      icon: Warning,
      label: '库存预警',
      value: stats.low_stock_count || 0,
      color: '#ef4444',
      trend: -12
    },
    {
      icon: Folder,
      label: '在执项目',
      value: stats.active_projects || 0,
      color: '#10b981',
      trend: 8
    },
    {
      icon: ShoppingCart,
      label: '待收货',
      value: stats.pending_purchases || 0,
      color: '#f59e0b',
      trend: 3
    }
  ]
})

const dashboardData = reactive({
  systemStats: {}
})

// 数字动画效果
const animateValue = (index, start, end, duration = 1000) => {
  const range = end - start
  const increment = range / (duration / 16)
  let current = start

  const timer = setInterval(() => {
    current += increment
    if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
      current = end
      clearInterval(timer)
    }
    animatedValues.value[index] = Math.round(current)
  }, 16)
}

// 监听统计数据变化，触发数字动画
watch(() => systemStats.value, (newStats) => {
  newStats.forEach((stat, index) => {
    animateValue(index, animatedValues.value[index], stat.value, 1500)
  })
}, { immediate: true })

const loadDashboard = async () => {
  loading.value = true
  try {
    const res = await getDashboard()
    const data = res.data

    stockAlerts.value = data.stockAlerts || []
    upcomingDeliveries.value = data.upcomingDeliveries || []
    projectStats.value = data.projectStats || []
    recentTransactions.value = data.recentTransactions || []
    dashboardData.systemStats = data.systemStats || {}
  } catch (error) {
    ElMessage.error('加载看板数据失败')
  } finally {
    loading.value = false
  }
}

const calculateKitRate = (row) => {
  if (!row.total_materials) return 0
  return Math.round((row.ready_materials / row.total_materials) * 100)
}

const getProgressColor = (percentage) => {
  if (percentage >= 80) return '#10b981'
  if (percentage >= 50) return '#f59e0b'
  return '#ef4444'
}

const getStatusType = (status) => {
  const types = {
    pending: 'info',
    confirmed: 'success',
    in_transit: 'warning',
    received: 'success'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待确认',
    confirmed: '已确认',
    in_transit: '在途',
    received: '已到货'
  }
  return texts[status] || status
}

// 粒子位置生成
const getParticleStyle = (index) => {
  const size = Math.random() * 60 + 20
  const left = Math.random() * 100
  const animationDuration = Math.random() * 10 + 15
  const animationDelay = Math.random() * 5

  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${left}%`,
    bottom: `-${size}px`,
    animationDuration: `${animationDuration}s`,
    animationDelay: `${animationDelay}s`
  }
}

const handleStatHover = (index) => {
  hoveredIndex.value = index
}

const handleStatLeave = () => {
  hoveredIndex.value = -1
}

onMounted(() => {
  loadDashboard()

  // 定时刷新数据
  setInterval(() => {
    loadDashboard()
  }, 60000) // 每分钟刷新一次
})
</script>

<style lang="scss" scoped>
.dashboard-container {
  position: relative;
  padding: 32px;
  min-height: 100vh;
  overflow: hidden;
}

/* ============================================
   粒子背景效果
   ============================================ */
.particles-bg {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}

.particle {
  position: absolute;
  background: radial-gradient(circle, rgba(102, 126, 234, 0.15) 0%, transparent 70%);
  border-radius: 50%;
  animation: floatUp 20s linear infinite;
  opacity: 0;
}

@keyframes floatUp {
  0% {
    opacity: 0;
    transform: translateY(0) rotate(0deg);
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateY(-100vh) rotate(360deg);
  }
}

/* ============================================
   页面标题区域
   ============================================ */
.page-header {
  position: relative;
  z-index: 1;
  margin-bottom: 32px;
  animation: fadeInDown 0.6s var(--ease-smooth);
}

.page-title {
  font-size: 36px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 16px;

  .title-icon {
    font-size: 42px;
    animation: bounce 2s infinite;
  }

  .title-decoration {
    flex: 1;
    height: 4px;
    background: var(--primary-gradient);
    border-radius: var(--radius-full);
    margin-left: 16px;
    animation: expandWidth 1s var(--ease-smooth);
  }
}

@keyframes expandWidth {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}

.page-subtitle {
  font-size: 16px;
  color: var(--text-secondary);
  margin-left: 58px;
}

/* ============================================
   统计卡片增强版
   ============================================ */
.stats-row {
  position: relative;
  z-index: 1;
  margin-bottom: 24px;

  .el-col {
    animation: fadeInUp 0.6s var(--ease-spring) both;
  }
}

.stat-card-enhanced {
  position: relative;
  padding: 28px;
  background: var(--bg-primary);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
  transition: all 0.4s var(--ease-spring);
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 4px;
    background: var(--primary-gradient);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.5s var(--ease-smooth);
  }

  &:hover {
    transform: translateY(-12px) scale(1.03);
    box-shadow: var(--shadow-2xl);
    border-color: var(--primary-color);

    &::before {
      transform: scaleX(1);
    }

    .stat-icon-enhanced {
      transform: scale(1.2) rotate(10deg);
      filter: drop-shadow(0 8px 16px rgba(102, 126, 234, 0.4));
    }

    .stat-shine {
      left: 100%;
    }

    .icon-pulse {
      animation: pulse 1.5s infinite;
    }
  }

  // 背景装饰
  .stat-bg-decoration {
    position: absolute;
    top: -50px;
    right: -50px;
    width: 200px;
    height: 200px;
    opacity: 0.5;
    transition: all 0.5s var(--ease-smooth);

    svg {
      width: 100%;
      height: 100%;
      animation: rotate 20s linear infinite;
    }
  }

  // 图标容器
  .stat-icon-wrapper {
    position: relative;
    display: inline-flex;
    margin-bottom: 20px;
  }

  .stat-icon-enhanced {
    position: relative;
    z-index: 2;
    padding: 16px;
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1));
    border-radius: var(--radius-xl);
    color: var(--primary-color);
    transition: all 0.4s var(--ease-spring);
  }

  .icon-pulse {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: var(--primary-color);
    opacity: 0;
    z-index: 1;
  }

  // 内容区域
  .stat-content {
    position: relative;
    z-index: 2;
  }

  .stat-value-enhanced {
    font-size: 42px;
    font-weight: 800;
    margin: 12px 0;
    background: var(--primary-gradient);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    line-height: 1;
    transition: all 0.3s var(--ease-smooth);
  }

  .stat-label-enhanced {
    font-size: 15px;
    color: var(--text-secondary);
    font-weight: 600;
    letter-spacing: 0.5px;
  }

  // 趋势指示器
  .stat-trend {
    position: absolute;
    top: 24px;
    right: 24px;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    font-weight: 700;
    padding: 6px 12px;
    border-radius: var(--radius-full);
    z-index: 2;

    .el-icon {
      animation: bounce 2s infinite;
    }
  }

  // 闪光效果
  .stat-shine {
    position: absolute;
    top: 0;
    left: -100%;
    width: 50%;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.4),
      transparent
    );
    transition: left 0.7s var(--ease-smooth);
    z-index: 3;
  }
}


/* ============================================
   预警和履约卡片区域
   ============================================ */
.alerts-row {
  position: relative;
  z-index: 1;
  margin-bottom: 24px;

  .fade-in-left {
    animation: fadeInLeft 0.7s var(--ease-smooth);
  }

  .fade-in-right {
    animation: fadeInRight 0.7s var(--ease-smooth);
  }
}

.alert-card {
  height: 100%;
  transition: all 0.3s var(--ease-smooth);

  &:hover {
    transform: translateY(-8px);
    box-shadow: var(--shadow-xl);
  }
}

.card-header-enhanced {
  display: flex;
  justify-content: space-between;
  align-items: center;

  .header-left {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .header-icon {
    width: 48px;
    height: 48px;
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    transition: all 0.3s var(--ease-spring);

    &.danger-icon {
      background: linear-gradient(135deg, rgba(239, 68, 68, 0.1), rgba(239, 68, 68, 0.2));
      color: var(--danger-color);
      animation: pulse 2s infinite;
    }

    &.success-icon {
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.2));
      color: var(--success-color);
    }

    &.info-icon {
      background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(59, 130, 246, 0.2));
      color: var(--info-color);
    }

    &.warning-icon {
      background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(245, 158, 11, 0.2));
      color: var(--warning-color);
    }
  }

  .header-text {
    h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.4;
    }

    .header-subtitle {
      font-size: 13px;
      color: var(--text-tertiary);
      font-weight: 500;
    }
  }
}

.badge-enhanced {
  position: relative;

  .alert-indicator {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--danger-color);
    opacity: 0.2;
  }

  .success-indicator {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--success-color);
    opacity: 0.2;
  }

  .pulsing {
    animation: pulse 2s infinite;
  }
}

.table-wrapper {
  margin-top: 16px;
}

.enhanced-table {
  :deep(.el-table__row) {
    transition: all 0.2s var(--ease-smooth);

    &:hover {
      transform: scale(1.01);
    }
  }
}

.danger-text {
  color: var(--danger-color);
  font-weight: 600;
}

.success-text {
  color: var(--success-color);
  font-weight: 600;
}

.pulse-text {
  animation: pulse 2s infinite;
}

/* ============================================
   项目执行和时间轴区域
   ============================================ */
.bottom-row {
  position: relative;
  z-index: 1;

  .fade-in-up {
    animation: fadeInUp 0.7s var(--ease-smooth) both;
  }
}

.project-card,
.timeline-card {
  height: 100%;
  transition: all 0.3s var(--ease-smooth);

  &:hover {
    transform: translateY(-8px);
    box-shadow: var(--shadow-xl);
  }
}

.project-table {
  .project-code-cell {
    .project-badge {
      padding: 6px 16px;
      background: var(--primary-gradient);
      color: white;
      border-radius: var(--radius-full);
      font-weight: 600;
      font-size: 13px;
      display: inline-block;
    }
  }

  .font-bold {
    font-weight: 700;
    font-size: 15px;
  }

  .progress-wrapper {
    padding: 8px 0;

    :deep(.el-progress__text) {
      font-weight: 700;
    }
  }

  .progress-text {
    font-weight: 700;
    font-size: 14px;
  }
}

.timeline-wrapper {
  max-height: 500px;
  overflow-y: auto;
  padding-right: 8px;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: var(--bg-secondary);
    border-radius: var(--radius-full);
  }

  &::-webkit-scrollbar-thumb {
    background: var(--border-color);
    border-radius: var(--radius-full);

    &:hover {
      background: var(--text-tertiary);
    }
  }
}

.timeline-item-enhanced {
  animation: fadeInLeft 0.5s var(--ease-smooth);

  .timeline-content {
    padding: 12px;
    background: var(--bg-secondary);
    border-radius: var(--radius-md);
    transition: all 0.3s var(--ease-smooth);

    &:hover {
      background: var(--bg-primary);
      box-shadow: var(--shadow-sm);
      transform: translateX(8px);
    }

    .timeline-text {
      margin: 8px 0;
      font-size: 14px;

      strong {
        color: var(--text-primary);
      }

      .quantity-badge {
        margin-left: 8px;
        padding: 2px 8px;
        background: var(--primary-color);
        color: white;
        border-radius: var(--radius-sm);
        font-size: 12px;
        font-weight: 600;
      }
    }

    .timeline-operator {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--text-secondary);
      margin-top: 6px;

      .el-icon {
        font-size: 14px;
      }
    }
  }
}

/* ============================================
   响应式优化
   ============================================ */
@media screen and (max-width: 1200px) {
  .dashboard-container {
    padding: 20px;
  }

  .page-title {
    font-size: 28px;

    .title-icon {
      font-size: 32px;
    }
  }

  .stat-card-enhanced {
    padding: 20px;

    .stat-value-enhanced {
      font-size: 32px;
    }
  }
}

@media screen and (max-width: 768px) {
  .dashboard-container {
    padding: 16px;
  }

  .page-title {
    font-size: 24px;
    flex-wrap: wrap;

    .title-decoration {
      width: 100%;
      margin: 8px 0 0 0;
    }
  }

  .stats-row {
    .el-col {
      margin-bottom: 16px;
    }
  }

  .stat-card-enhanced {
    padding: 16px;

    .stat-icon-enhanced {
      padding: 12px;
      font-size: 32px;
    }

    .stat-value-enhanced {
      font-size: 28px;
    }

    .stat-label-enhanced {
      font-size: 13px;
    }
  }

  .alerts-row,
  .bottom-row {
    .el-col {
      margin-bottom: 16px;
    }
  }
}
</style>


