<template>
  <div class="enhanced-page-container">
    <!-- 页面标题区域 -->
    <div class="page-header-section" v-if="showHeader">
      <div class="header-content">
        <div class="header-left">
          <div class="header-icon" v-if="icon">
            <el-icon :size="32">
              <component :is="icon" />
            </el-icon>
            <div class="icon-glow"></div>
          </div>
          <div class="header-text">
            <h1 class="page-title">{{ title }}</h1>
            <p class="page-subtitle" v-if="subtitle">{{ subtitle }}</p>
          </div>
        </div>
        <div class="header-right">
          <slot name="header-actions"></slot>
        </div>
      </div>
      <div class="header-decoration"></div>
    </div>
    
    <!-- 主内容区域 -->
    <div class="page-content-section">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    default: ''
  },
  subtitle: {
    type: String,
    default: ''
  },
  icon: {
    type: [Object, String],
    default: null
  },
  showHeader: {
    type: Boolean,
    default: true
  }
})
</script>

<style lang="scss" scoped>
.enhanced-page-container {
  padding: 24px;
  min-height: 100%;
  animation: fadeInUp 0.5s var(--ease-smooth);
}

/* 页面标题区域 */
.page-header-section {
  position: relative;
  margin-bottom: 32px;
  padding-bottom: 24px;
  
  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: relative;
    z-index: 2;
    
    .header-left {
      display: flex;
      align-items: center;
      gap: 20px;
      
      .header-icon {
        position: relative;
        width: 64px;
        height: 64px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--primary-gradient);
        border-radius: var(--radius-xl);
        color: white;
        box-shadow: 0 8px 16px rgba(102, 126, 234, 0.3);
        animation: float 3s ease-in-out infinite;
        
        .icon-glow {
          position: absolute;
          width: 100%;
          height: 100%;
          background: var(--primary-gradient);
          border-radius: var(--radius-xl);
          filter: blur(12px);
          opacity: 0.5;
          animation: pulse 2s ease-in-out infinite;
        }
        
        .el-icon {
          position: relative;
          z-index: 2;
        }
      }
      
      .header-text {
        .page-title {
          font-size: 28px;
          font-weight: 700;
          margin: 0 0 4px 0;
          background: var(--primary-gradient);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: fadeInLeft 0.6s var(--ease-smooth);
        }
        
        .page-subtitle {
          font-size: 14px;
          color: var(--text-secondary);
          margin: 0;
          animation: fadeInLeft 0.6s var(--ease-smooth) 0.1s both;
        }
      }
    }
    
    .header-right {
      animation: fadeInRight 0.6s var(--ease-smooth) 0.2s both;
    }
  }
  
  .header-decoration {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--primary-gradient);
    opacity: 0.3;
    
    &::after {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      height: 100%;
      width: 100px;
      background: var(--primary-gradient);
      animation: shimmer 2s infinite;
    }
  }
}

/* 主内容区域 */
.page-content-section {
  animation: fadeInUp 0.6s var(--ease-smooth) 0.3s both;
}

/* 响应式 */
@media screen and (max-width: 768px) {
  .enhanced-page-container {
    padding: 16px;
  }
  
  .page-header-section {
    .header-content {
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
      
      .header-left {
        .header-icon {
          width: 48px;
          height: 48px;
          
          .el-icon {
            font-size: 24px;
          }
        }
        
        .header-text {
          .page-title {
            font-size: 22px;
          }
        }
      }
    }
  }
}
</style>

