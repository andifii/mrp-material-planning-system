<template>
  <div class="page-container">
    <el-tabs v-model="activeTab">
      <!-- 采购单管理 -->
      <el-tab-pane label="采购单管理" name="orders">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>采购单列表</span>
              <el-button type="primary" @click="handleAdd">
                <el-icon><Plus /></el-icon> 新建采购单
              </el-button>
            </div>
          </template>
          
          <el-table :data="purchaseList" v-loading="loading" border stripe>
            <el-table-column prop="po_number" label="采购单号" width="140" fixed />
            <el-table-column prop="project_code" label="项目编号" width="120" />
            <el-table-column prop="material_code" label="物料编码" width="120" />
            <el-table-column prop="material_name" label="物料名称" min-width="150" />
            <el-table-column prop="purchase_quantity" label="采购数量" width="100" align="right" />
            <el-table-column prop="expected_date" label="预计到货日" width="110" />
            <el-table-column prop="supplier" label="供应商" width="150" show-overflow-tooltip />
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" size="small">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-dropdown @command="(cmd) => handleCommand(cmd, row)">
                  <el-button size="small">
                    操作 <el-icon class="el-icon--right"><arrow-down /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="confirm">确认</el-dropdown-item>
                      <el-dropdown-item command="transit">标记在途</el-dropdown-item>
                      <el-dropdown-item command="receive">已到货</el-dropdown-item>
                      <el-dropdown-item command="cancel" divided>取消</el-dropdown-item>
                      <el-dropdown-item command="delete">删除</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
      
      <!-- 采购建议 -->
      <el-tab-pane label="采购建议" name="suggestions">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>基于 MRP 计算的采购建议</span>
              <el-button @click="loadSuggestions">
                <el-icon><Refresh /></el-icon> 刷新
              </el-button>
            </div>
          </template>
          
          <el-table :data="suggestionList" v-loading="loading" border stripe>
            <el-table-column prop="project_code" label="项目编号" width="120" />
            <el-table-column prop="material_code" label="物料编码" width="120" />
            <el-table-column prop="material_name" label="物料名称" min-width="150" />
            <el-table-column prop="suggested_quantity" label="建议采购量" width="110" align="right">
              <template #default="{ row }">
                <el-tag type="danger">{{ row.suggested_quantity }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="suggested_order_date" label="建议下单日" width="110" />
            <el-table-column prop="required_date" label="需求日期" width="110" />
            <el-table-column prop="lead_time" label="提前期" width="80" align="center" />
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button size="small" type="primary" @click="createPOFromSuggestion(row)">
                  生成采购单
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>
    
    <!-- 新建采购单对话框 -->
    <el-dialog v-model="dialogVisible" title="新建采购单" width="600px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="采购单号" prop="po_number">
          <el-input v-model="form.po_number" placeholder="PO-YYYYMMDD-001" />
        </el-form-item>
        <el-form-item label="项目编号">
          <el-input v-model="form.project_code" />
        </el-form-item>
        <el-form-item label="物料编码" prop="material_code">
          <el-input v-model="form.material_code" />
        </el-form-item>
        <el-form-item label="采购数量" prop="purchase_quantity">
          <el-input-number v-model="form.purchase_quantity" :min="0.01" :precision="2" />
        </el-form-item>
        <el-form-item label="预计到货日" prop="expected_date">
          <el-date-picker
            v-model="form.expected_date"
            type="date"
            value-format="YYYY-MM-DD"
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="供应商">
          <el-input v-model="form.supplier" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import {
  getPurchaseOrders,
  createPurchaseOrder,
  updatePurchaseOrderStatus,
  deletePurchaseOrder,
  getPurchaseSuggestions
} from '@/api/purchase'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const activeTab = ref('orders')
const dialogVisible = ref(false)
const purchaseList = ref([])
const suggestionList = ref([])
const formRef = ref()

const form = reactive({
  po_number: '',
  project_code: '',
  material_code: '',
  purchase_quantity: 1,
  expected_date: '',
  supplier: ''
})

const rules = {
  po_number: [{ required: true, message: '请输入采购单号', trigger: 'blur' }],
  material_code: [{ required: true, message: '请输入物料编码', trigger: 'blur' }],
  purchase_quantity: [{ required: true, message: '请输入采购数量', trigger: 'blur' }],
  expected_date: [{ required: true, message: '请选择预计到货日', trigger: 'change' }]
}

const loadPurchaseOrders = async () => {
  loading.value = true
  try {
    const res = await getPurchaseOrders()
    purchaseList.value = res.data
  } catch (error) {
    ElMessage.error('加载采购单失败')
  } finally {
    loading.value = false
  }
}

const loadSuggestions = async () => {
  loading.value = true
  try {
    const res = await getPurchaseSuggestions()
    suggestionList.value = res.data
  } catch (error) {
    ElMessage.error('加载采购建议失败')
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  dialogVisible.value = true
}

const createPOFromSuggestion = (row) => {
  form.po_number = `PO-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-001`
  form.project_code = row.project_code
  form.material_code = row.material_code
  form.purchase_quantity = row.suggested_quantity
  form.expected_date = row.required_date
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await createPurchaseOrder(form)
      ElMessage.success('采购单创建成功')
      dialogVisible.value = false
      loadPurchaseOrders()
    } catch (error) {
      ElMessage.error('创建失败')
    }
  })
}

const handleCommand = async (command, row) => {
  const statusMap = {
    confirm: 'confirmed',
    transit: 'in_transit',
    receive: 'received',
    cancel: 'cancelled'
  }
  
  if (command === 'delete') {
    ElMessageBox.confirm('确定删除此采购单？', '提示', {
      type: 'warning'
    }).then(async () => {
      try {
        await deletePurchaseOrder(row.po_number)
        ElMessage.success('删除成功')
        loadPurchaseOrders()
      } catch (error) {
        ElMessage.error('删除失败')
      }
    })
  } else {
    try {
      await updatePurchaseOrderStatus(row.po_number, statusMap[command])
      ElMessage.success('状态更新成功')
      loadPurchaseOrders()
    } catch (error) {
      ElMessage.error('更新失败')
    }
  }
}

const getStatusType = (status) => {
  const types = {
    pending: 'info',
    confirmed: 'success',
    in_transit: 'warning',
    received: 'success',
    cancelled: 'danger'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待确认',
    confirmed: '已确认',
    in_transit: '在途',
    received: '已到货',
    cancelled: '已取消'
  }
  return texts[status] || status
}

onMounted(() => {
  loadPurchaseOrders()
  loadSuggestions()
})
</script>

