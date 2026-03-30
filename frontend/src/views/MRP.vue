<template>
  <div class="page-container">
    <el-card shadow="hover" style="margin-bottom: 20px;">
      <template #header>
        <div class="card-header">
          <span>MRP 智能引擎</span>
          <el-button type="primary" :loading="calculating" @click="runMRPCalculation">
            <el-icon><Histogram /></el-icon> {{ calculating ? '计算中...' : '运行 MRP 计算' }}
          </el-button>
        </div>
      </template>
      
      <!-- 搜索栏 -->
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="项目编号">
          <el-input v-model="searchForm.project_code" placeholder="请输入项目编号" clearable />
        </el-form-item>
        <el-form-item label="物料编码">
          <el-input v-model="searchForm.material_code" placeholder="请输入物料编码" clearable />
        </el-form-item>
        <el-form-item label="仅显示缺料">
          <el-switch v-model="searchForm.shortage_only" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadMRPResults">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <!-- MRP 计算结果 -->
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>MRP 运算结果</span>
          <el-space>
            <el-tag type="info">总计: {{ mrpResults.length }} 项</el-tag>
            <el-tag type="danger">缺料: {{ shortageCount }} 项</el-tag>
          </el-space>
        </div>
      </template>
      
      <el-table :data="mrpResults" v-loading="loading" border stripe>
        <el-table-column prop="project_code" label="项目编号" width="120" fixed />
        <el-table-column prop="material_code" label="物料编码" width="120" />
        <el-table-column prop="material_name" label="物料名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="unit" label="单位" width="70" align="center" />
        <el-table-column prop="gross_requirement" label="毛需求" width="90" align="right" />
        <el-table-column prop="available_stock" label="可用库存" width="100" align="right">
          <template #default="{ row }">
            <span style="color: #67c23a;">{{ row.available_stock }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="in_transit" label="在途数量" width="90" align="right">
          <template #default="{ row }">
            <span style="color: #e6a23c;">{{ row.in_transit }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="net_requirement" label="净需求" width="90" align="right">
          <template #default="{ row }">
            <el-tag :type="row.net_requirement > 0 ? 'danger' : 'success'" size="small">
              {{ row.net_requirement }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="suggested_order_date" label="建议下单日" width="110" />
        <el-table-column prop="delivery_date" label="需求日期" width="110" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              size="small"
              type="primary"
              @click="viewProjectKit(row)"
            >
              齐套率
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    
    <!-- 项目齐套率对话框 -->
    <el-dialog v-model="kitDialogVisible" title="项目齐套率分析" width="800px">
      <div v-if="kitRateData" style="margin-bottom: 20px;">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="项目编号">{{ kitRateData.project_code }}</el-descriptions-item>
          <el-descriptions-item label="齐套率">
            <el-progress
              :percentage="parseFloat(kitRateData.kit_rate)"
              :color="getProgressColor(parseFloat(kitRateData.kit_rate))"
            />
          </el-descriptions-item>
          <el-descriptions-item label="物料总数">{{ kitRateData.total_items }}</el-descriptions-item>
          <el-descriptions-item label="已齐套">
            <el-tag type="success">{{ kitRateData.ready_items }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="缺料数">
            <el-tag type="danger">{{ kitRateData.shortage_items }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </div>
      
      <el-table :data="kitRateData?.materials || []" border stripe max-height="400">
        <el-table-column prop="material_code" label="物料编码" width="120" />
        <el-table-column prop="material_name" label="物料名称" min-width="150" />
        <el-table-column prop="gross_requirement" label="需求量" width="90" align="right" />
        <el-table-column prop="available_stock" label="库存" width="90" align="right" />
        <el-table-column prop="net_requirement" label="缺口" width="90" align="right" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.kit_status === '齐套' ? 'success' : 'danger'" size="small">
              {{ row.kit_status }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { calculateMRP, getMRPResults, getProjectKitRate } from '@/api/mrp'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const calculating = ref(false)
const kitDialogVisible = ref(false)
const mrpResults = ref([])
const kitRateData = ref(null)

const searchForm = reactive({
  project_code: '',
  material_code: '',
  shortage_only: false
})

const shortageCount = computed(() => {
  return mrpResults.value.filter(item => item.net_requirement > 0).length
})

const runMRPCalculation = async () => {
  calculating.value = true
  try {
    await calculateMRP({
      project_code: searchForm.project_code || undefined
    })
    ElMessage.success('MRP 计算完成')
    loadMRPResults()
  } catch (error) {
    ElMessage.error('MRP 计算失败')
  } finally {
    calculating.value = false
  }
}

const loadMRPResults = async () => {
  loading.value = true
  try {
    const params = {
      ...searchForm,
      shortage_only: searchForm.shortage_only ? 'true' : 'false'
    }
    const res = await getMRPResults(params)
    mrpResults.value = res.data
  } catch (error) {
    ElMessage.error('加载 MRP 结果失败')
  } finally {
    loading.value = false
  }
}

const viewProjectKit = async (row) => {
  try {
    const res = await getProjectKitRate(row.project_code)
    kitRateData.value = res.data
    kitDialogVisible.value = true
  } catch (error) {
    ElMessage.error('加载齐套率失败')
  }
}

const getProgressColor = (percentage) => {
  if (percentage >= 80) return '#67c23a'
  if (percentage >= 50) return '#e6a23c'
  return '#f56c6c'
}

const resetSearch = () => {
  searchForm.project_code = ''
  searchForm.material_code = ''
  searchForm.shortage_only = false
  loadMRPResults()
}

onMounted(() => {
  loadMRPResults()
})
</script>

