<template>
  <div class="page-container">
    <el-tabs v-model="activeTab">
      <!-- 出入库管理 -->
      <el-tab-pane label="出入库管理" name="transaction">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>出入库操作</span>
              <el-button type="primary" @click="handleAddTransaction">
                <el-icon><Plus /></el-icon> 新增出入库
              </el-button>
            </div>
          </template>
          
          <el-table :data="transactionList" v-loading="loading" border stripe>
            <el-table-column prop="transaction_id" label="流水号" width="80" />
            <el-table-column prop="material_code" label="物料编码" width="120" />
            <el-table-column prop="material_name" label="物料名称" min-width="150" />
            <el-table-column label="类型" width="80">
              <template #default="{ row }">
                <el-tag :type="row.transaction_type === 'in' ? 'success' : 'warning'" size="small">
                  {{ row.transaction_type === 'in' ? '入库' : '出库' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="quantity" label="数量" width="90" align="right" />
            <el-table-column prop="related_order" label="关联单号" width="120" />
            <el-table-column prop="project_code" label="项目编号" width="110" />
            <el-table-column prop="operator_name" label="操作人" width="100" />
            <el-table-column prop="transaction_time" label="操作时间" width="160" />
          </el-table>
        </el-card>
      </el-tab-pane>
      
      <!-- 库存汇总 -->
      <el-tab-pane label="库存汇总" name="summary">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>库存汇总</span>
              <el-switch
                v-model="lowStockOnly"
                active-text="仅显示低库存"
                @change="loadInventorySummary"
              />
            </div>
          </template>
          
          <el-table :data="summaryList" v-loading="loading" border stripe>
            <el-table-column prop="material_code" label="物料编码" width="120" fixed />
            <el-table-column prop="material_name" label="物料名称" min-width="180" />
            <el-table-column prop="current_stock" label="当前库存" width="100" align="right">
              <template #default="{ row }">
                <span :style="{ color: getStockColor(row) }">{{ row.current_stock }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="safety_stock" label="安全库存" width="100" align="right" />
            <el-table-column prop="total_in" label="累计入库" width="100" align="right" />
            <el-table-column prop="total_out" label="累计出库" width="100" align="right" />
            <el-table-column label="库存状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStockStatusType(row.stock_status)" size="small">
                  {{ row.stock_status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button size="small" @click="handleStockCheck(row)">盘点</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>
    
    <!-- 出入库对话框 -->
    <el-dialog v-model="transactionDialogVisible" title="新增出入库记录" width="500px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="物料编码" prop="material_code">
          <el-input v-model="form.material_code" placeholder="请输入物料编码" />
        </el-form-item>
        <el-form-item label="操作类型" prop="transaction_type">
          <el-radio-group v-model="form.transaction_type">
            <el-radio label="in">入库</el-radio>
            <el-radio label="out">出库</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="数量" prop="quantity">
          <el-input-number v-model="form.quantity" :min="0.01" :precision="2" />
        </el-form-item>
        <el-form-item label="关联单号">
          <el-input v-model="form.related_order" placeholder="如：采购单号/生产单号" />
        </el-form-item>
        <el-form-item label="项目编号">
          <el-input v-model="form.project_code" placeholder="关联项目编号" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="transactionDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitTransaction">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- 库存盘点对话框 -->
    <el-dialog v-model="checkDialogVisible" title="库存盘点" width="400px">
      <el-form label-width="120px">
        <el-form-item label="物料编码">
          <el-input v-model="checkForm.material_code" disabled />
        </el-form-item>
        <el-form-item label="物料名称">
          <el-input v-model="checkForm.material_name" disabled />
        </el-form-item>
        <el-form-item label="系统库存">
          <el-input v-model="checkForm.system_stock" disabled />
        </el-form-item>
        <el-form-item label="实际库存" required>
          <el-input-number v-model="checkForm.actual_quantity" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="盘点备注">
          <el-input v-model="checkForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="checkDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitCheck">确认盘点</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getTransactions, createTransaction, getInventorySummary, stockCheck } from '@/api/inventory'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const activeTab = ref('transaction')
const transactionDialogVisible = ref(false)
const checkDialogVisible = ref(false)
const lowStockOnly = ref(false)
const transactionList = ref([])
const summaryList = ref([])
const formRef = ref()

const form = reactive({
  material_code: '',
  transaction_type: 'in',
  quantity: 1,
  related_order: '',
  project_code: '',
  remark: ''
})

const checkForm = reactive({
  material_code: '',
  material_name: '',
  system_stock: 0,
  actual_quantity: 0,
  remark: ''
})

const rules = {
  material_code: [{ required: true, message: '请输入物料编码', trigger: 'blur' }],
  transaction_type: [{ required: true, message: '请选择操作类型', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'blur' }]
}

const loadTransactions = async () => {
  loading.value = true
  try {
    const res = await getTransactions()
    transactionList.value = res.data
  } catch (error) {
    ElMessage.error('加载出入库记录失败')
  } finally {
    loading.value = false
  }
}

const loadInventorySummary = async () => {
  loading.value = true
  try {
    const params = lowStockOnly.value ? { low_stock_only: 'true' } : {}
    const res = await getInventorySummary(params)
    summaryList.value = res.data
  } catch (error) {
    ElMessage.error('加载库存汇总失败')
  } finally {
    loading.value = false
  }
}

const handleAddTransaction = () => {
  transactionDialogVisible.value = true
}

const handleSubmitTransaction = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await createTransaction(form)
      ElMessage.success('出入库记录创建成功')
      transactionDialogVisible.value = false
      loadTransactions()
      loadInventorySummary()
    } catch (error) {
      ElMessage.error('创建失败')
    }
  })
}

const handleStockCheck = (row) => {
  checkForm.material_code = row.material_code
  checkForm.material_name = row.material_name
  checkForm.system_stock = row.current_stock
  checkForm.actual_quantity = row.current_stock
  checkForm.remark = ''
  checkDialogVisible.value = true
}

const handleSubmitCheck = async () => {
  try {
    await stockCheck({
      material_code: checkForm.material_code,
      actual_quantity: checkForm.actual_quantity,
      remark: checkForm.remark
    })
    ElMessage.success('盘点完成')
    checkDialogVisible.value = false
    loadInventorySummary()
  } catch (error) {
    ElMessage.error('盘点失败')
  }
}

const getStockColor = (row) => {
  if (row.current_stock < row.safety_stock) return '#f56c6c'
  if (row.current_stock < row.safety_stock * 1.5) return '#e6a23c'
  return '#67c23a'
}

const getStockStatusType = (status) => {
  const types = {
    '预警': 'danger',
    '偏低': 'warning',
    '正常': 'success'
  }
  return types[status] || 'info'
}

onMounted(() => {
  loadTransactions()
  loadInventorySummary()
})
</script>

