<template>
  <div class="page-container">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>物料档案管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon> 新增物料
          </el-button>
        </div>
      </template>
      
      <!-- 搜索栏 -->
      <el-form :inline="true" :model="searchForm" style="margin-bottom: 15px;">
        <el-form-item label="搜索">
          <el-input v-model="searchForm.search" placeholder="物料编码/名称" clearable />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="searchForm.category" placeholder="请选择" clearable>
            <el-option label="原材料" value="原材料" />
            <el-option label="半成品" value="半成品" />
            <el-option label="成品" value="成品" />
            <el-option label="辅料" value="辅料" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadMaterials">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 物料列表 -->
      <el-table :data="materialList" v-loading="loading" border stripe>
        <el-table-column prop="material_code" label="物料编码" width="120" fixed />
        <el-table-column prop="material_name" label="物料名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="model" label="型号规格" width="120" show-overflow-tooltip />
        <el-table-column prop="unit" label="单位" width="80" align="center" />
        <el-table-column prop="current_stock" label="当前库存" width="100" align="right">
          <template #default="{ row }">
            <span :style="{ color: row.current_stock < row.safety_stock ? '#f56c6c' : '#67c23a' }">
              {{ row.current_stock }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="safety_stock" label="安全库存" width="100" align="right" />
        <el-table-column prop="lead_time" label="提前期(天)" width="100" align="center" />
        <el-table-column prop="category" label="分类" width="100" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    
    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="物料编码" prop="material_code">
          <el-input v-model="form.material_code" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="物料名称" prop="material_name">
          <el-input v-model="form.material_name" />
        </el-form-item>
        <el-form-item label="型号规格">
          <el-input v-model="form.model" />
        </el-form-item>
        <el-form-item label="规格说明">
          <el-input v-model="form.specification" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="单位" prop="unit">
          <el-select v-model="form.unit">
            <el-option label="个" value="个" />
            <el-option label="件" value="件" />
            <el-option label="套" value="套" />
            <el-option label="kg" value="kg" />
            <el-option label="米" value="米" />
            <el-option label="升" value="升" />
          </el-select>
        </el-form-item>
        <el-form-item label="安全库存" prop="safety_stock">
          <el-input-number v-model="form.safety_stock" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="提前期(天)" prop="lead_time">
          <el-input-number v-model="form.lead_time" :min="0" />
        </el-form-item>
        <el-form-item label="单价">
          <el-input-number v-model="form.unit_price" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="物料分类">
          <el-select v-model="form.category">
            <el-option label="原材料" value="原材料" />
            <el-option label="半成品" value="半成品" />
            <el-option label="成品" value="成品" />
            <el-option label="辅料" value="辅料" />
          </el-select>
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
import { getMaterials, createMaterial, updateMaterial, deleteMaterial } from '@/api/material'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const materialList = ref([])
const formRef = ref()

const searchForm = reactive({
  search: '',
  category: ''
})

const form = reactive({
  material_code: '',
  material_name: '',
  model: '',
  specification: '',
  unit: '个',
  safety_stock: 0,
  lead_time: 0,
  unit_price: 0,
  category: '原材料'
})

const rules = {
  material_code: [{ required: true, message: '请输入物料编码', trigger: 'blur' }],
  material_name: [{ required: true, message: '请输入物料名称', trigger: 'blur' }],
  unit: [{ required: true, message: '请选择单位', trigger: 'change' }]
}

const dialogTitle = ref('新增物料')

const loadMaterials = async () => {
  loading.value = true
  try {
    const res = await getMaterials(searchForm)
    materialList.value = res.data
  } catch (error) {
    ElMessage.error('加载物料列表失败')
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  isEdit.value = false
  dialogTitle.value = '新增物料'
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  dialogTitle.value = '编辑物料'
  Object.assign(form, row)
  dialogVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定删除物料 ${row.material_name}？`, '提示', {
    type: 'warning'
  }).then(async () => {
    try {
      await deleteMaterial(row.material_code)
      ElMessage.success('删除成功')
      loadMaterials()
    } catch (error) {
      ElMessage.error('删除失败')
    }
  })
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      if (isEdit.value) {
        await updateMaterial(form.material_code, form)
        ElMessage.success('更新成功')
      } else {
        await createMaterial(form)
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadMaterials()
    } catch (error) {
      ElMessage.error(isEdit.value ? '更新失败' : '创建失败')
    }
  })
}

const resetForm = () => {
  Object.assign(form, {
    material_code: '',
    material_name: '',
    model: '',
    specification: '',
    unit: '个',
    safety_stock: 0,
    lead_time: 0,
    unit_price: 0,
    category: '原材料'
  })
  formRef.value?.resetFields()
}

const resetSearch = () => {
  searchForm.search = ''
  searchForm.category = ''
  loadMaterials()
}

onMounted(() => {
  loadMaterials()
})
</script>

