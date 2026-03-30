<template>
  <div class="page-container">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>多模态智能录单</span>
          <el-button type="primary" @click="uploadDialogVisible = true">
            <el-icon><Upload /></el-icon> 上传订单文件
          </el-button>
        </div>
      </template>
      
      <!-- 订单列表 -->
      <el-form :inline="true" :model="searchForm" style="margin-bottom: 15px;">
        <el-form-item label="项目编号">
          <el-input v-model="searchForm.project_code" placeholder="请输入项目编号" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择" clearable>
            <el-option label="待确认" value="pending" />
            <el-option label="已确认" value="confirmed" />
            <el-option label="处理中" value="processing" />
            <el-option label="已完成" value="completed" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadOrders">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
      
      <el-table :data="orderList" v-loading="loading" border stripe>
        <el-table-column prop="order_id" label="ID" width="70" />
        <el-table-column prop="project_code" label="项目编号" width="120" />
        <el-table-column prop="material_code" label="物料编码" width="120" />
        <el-table-column prop="material_name" label="物料名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="demand_quantity" label="需求数量" width="100" align="right" />
        <el-table-column prop="delivery_date" label="交期" width="110" />
        <el-table-column prop="order_source" label="订单来源" width="150" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="confirmed_by_name" label="确认人" width="100" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    
    <!-- 文件上传对话框 -->
    <el-dialog v-model="uploadDialogVisible" title="上传订单文件" width="900px">
      <el-alert
        title="支持的文件格式：Excel (.xlsx, .xls), PDF (.pdf), Word (.docx, .doc)"
        type="info"
        :closable="false"
        style="margin-bottom: 15px;"
      />
      
      <el-upload
        ref="uploadRef"
        :auto-upload="false"
        :on-change="handleFileChange"
        :limit="1"
        drag
        accept=".xlsx,.xls,.pdf,.docx,.doc"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">
          将文件拖到此处，或 <em>点击上传</em>
        </div>
      </el-upload>
      
      <el-button
        type="primary"
        :loading="uploading"
        @click="handleUpload"
        style="margin-top: 15px; width: 100%;"
      >
        {{ uploading ? '解析中...' : '开始解析' }}
      </el-button>
    </el-dialog>
    
    <!-- 数据确认对话框 -->
    <el-dialog v-model="confirmDialogVisible" title="订单数据确认" width="1000px">
      <el-alert
        title="⚠️ 请仔细核对解析结果，支持双击单元格修改数据。确认无误后点击【确认提交】。"
        type="warning"
        :closable="false"
        style="margin-bottom: 15px;"
      />
      
      <el-table :data="parsedData" border stripe max-height="400">
        <el-table-column prop="project_code" label="项目编号" width="120">
          <template #default="{ row }">
            <el-input v-model="row.project_code" size="small" />
          </template>
        </el-table-column>
        <el-table-column prop="material_code" label="物料编码" width="120">
          <template #default="{ row }">
            <el-input v-model="row.material_code" size="small" />
          </template>
        </el-table-column>
        <el-table-column prop="demand_quantity" label="需求数量" width="100">
          <template #default="{ row }">
            <el-input-number v-model="row.demand_quantity" size="small" :min="0" />
          </template>
        </el-table-column>
        <el-table-column prop="delivery_date" label="交期" width="140">
          <template #default="{ row }">
            <el-date-picker
              v-model="row.delivery_date"
              type="date"
              size="small"
              value-format="YYYY-MM-DD"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="scope">
            <el-button
              size="small"
              type="danger"
              @click="parsedData.splice(scope.$index, 1)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <template #footer>
        <el-button @click="confirmDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmOrder">确认提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getOrders, uploadOrder, confirmOrder, deleteOrder } from '@/api/order'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Upload, UploadFilled } from '@element-plus/icons-vue'

const loading = ref(false)
const uploading = ref(false)
const uploadDialogVisible = ref(false)
const confirmDialogVisible = ref(false)
const orderList = ref([])
const parsedData = ref([])
const uploadRef = ref()
const currentFile = ref(null)
const currentFilePath = ref('')

const searchForm = reactive({
  project_code: '',
  status: ''
})

const loadOrders = async () => {
  loading.value = true
  try {
    const res = await getOrders(searchForm)
    orderList.value = res.data
  } catch (error) {
    ElMessage.error('加载订单列表失败')
  } finally {
    loading.value = false
  }
}

const handleFileChange = (file) => {
  currentFile.value = file.raw
}

const handleUpload = async () => {
  if (!currentFile.value) {
    ElMessage.warning('请先选择文件')
    return
  }
  
  uploading.value = true
  const formData = new FormData()
  formData.append('file', currentFile.value)
  
  try {
    const res = await uploadOrder(formData)
    ElMessage.success('文件解析成功，请确认数据')
    
    parsedData.value = res.data.parsedData || []
    currentFilePath.value = res.data.filePath || ''
    
    uploadDialogVisible.value = false
    confirmDialogVisible.value = true
    
    // 清空上传组件
    uploadRef.value?.clearFiles()
    currentFile.value = null
  } catch (error) {
    ElMessage.error('文件解析失败，请检查文件格式')
  } finally {
    uploading.value = false
  }
}

const handleConfirmOrder = async () => {
  if (parsedData.value.length === 0) {
    ElMessage.warning('没有可确认的订单数据')
    return
  }
  
  try {
    await confirmOrder({
      orders: parsedData.value,
      filePath: currentFilePath.value
    })
    ElMessage.success('订单确认成功')
    confirmDialogVisible.value = false
    loadOrders()
  } catch (error) {
    ElMessage.error('订单确认失败')
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定删除此订单？', '提示', {
    type: 'warning'
  }).then(async () => {
    try {
      await deleteOrder(row.order_id)
      ElMessage.success('删除成功')
      loadOrders()
    } catch (error) {
      ElMessage.error('删除失败')
    }
  })
}

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    confirmed: 'success',
    processing: 'primary',
    completed: 'info'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待确认',
    confirmed: '已确认',
    processing: '处理中',
    completed: '已完成'
  }
  return texts[status] || status
}

const resetSearch = () => {
  searchForm.project_code = ''
  searchForm.status = ''
  loadOrders()
}

onMounted(() => {
  loadOrders()
})
</script>

<style scoped>
.el-upload__text em {
  color: #409eff;
}
</style>

