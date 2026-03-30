<template>
  <div class="page-container">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>BOM 配方管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon> 新增BOM
          </el-button>
        </div>
      </template>
      
      <!-- 搜索栏 -->
      <el-form :inline="true" :model="searchForm" style="margin-bottom: 15px;">
        <el-form-item label="父项编码">
          <el-input v-model="searchForm.parent_code" placeholder="请输入父项编码" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.is_active" placeholder="请选择" clearable>
            <el-option label="生效" :value="1" />
            <el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadBOMs">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- BOM列表 -->
      <el-table :data="bomList" v-loading="loading" border stripe>
        <el-table-column prop="bom_id" label="ID" width="70" />
        <el-table-column prop="parent_code" label="父项编码" width="120" />
        <el-table-column prop="parent_name" label="父项名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="child_code" label="子项编码" width="120" />
        <el-table-column prop="child_name" label="子项名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="quantity" label="单机用量" width="100" align="right" />
        <el-table-column prop="child_unit" label="单位" width="70" align="center" />
        <el-table-column prop="level" label="层级" width="70" align="center" />
        <el-table-column prop="version" label="版本" width="80" />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? '生效' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="viewBOMTree(row)">查看树</el-button>
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    
    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="父项编码" prop="parent_code">
          <el-input v-model="form.parent_code" placeholder="成品/半成品编码" />
        </el-form-item>
        <el-form-item label="子项编码" prop="child_code">
          <el-input v-model="form.child_code" placeholder="零件/原料编码" />
        </el-form-item>
        <el-form-item label="单机用量" prop="quantity">
          <el-input-number v-model="form.quantity" :min="0.0001" :precision="4" :step="0.1" />
        </el-form-item>
        <el-form-item label="BOM层级">
          <el-input-number v-model="form.level" :min="1" :max="10" />
        </el-form-item>
        <el-form-item label="版本">
          <el-input v-model="form.version" placeholder="如: V1.0" />
        </el-form-item>
        <el-form-item label="是否生效">
          <el-switch v-model="form.is_active" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- BOM树形结构对话框 -->
    <el-dialog v-model="treeDialogVisible" title="BOM 树形结构" width="700px">
      <el-tree
        :data="bomTreeData"
        :props="{ label: 'label', children: 'children' }"
        default-expand-all
        node-key="child_code"
      >
        <template #default="{ node, data }">
          <span class="tree-node">
            <span>{{ data.label }}</span>
            <el-tag size="small" style="margin-left: 10px;">用量: {{ data.quantity }}</el-tag>
            <el-tag size="small" type="info" style="margin-left: 5px;">
              库存: {{ data.current_stock }}
            </el-tag>
          </span>
        </template>
      </el-tree>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getBOMs, getBOMTree, createBOM, updateBOM, deleteBOM } from '@/api/bom'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const dialogVisible = ref(false)
const treeDialogVisible = ref(false)
const isEdit = ref(false)
const bomList = ref([])
const bomTreeData = ref([])
const formRef = ref()

const searchForm = reactive({
  parent_code: '',
  is_active: null
})

const form = reactive({
  parent_code: '',
  child_code: '',
  quantity: 1,
  level: 1,
  version: 'V1.0',
  is_active: 1
})

const rules = {
  parent_code: [{ required: true, message: '请输入父项编码', trigger: 'blur' }],
  child_code: [{ required: true, message: '请输入子项编码', trigger: 'blur' }],
  quantity: [{ required: true, message: '请输入用量', trigger: 'blur' }]
}

const dialogTitle = ref('新增BOM')

const loadBOMs = async () => {
  loading.value = true
  try {
    const res = await getBOMs(searchForm)
    bomList.value = res.data
  } catch (error) {
    ElMessage.error('加载BOM列表失败')
  } finally {
    loading.value = false
  }
}

const viewBOMTree = async (row) => {
  try {
    const res = await getBOMTree(row.parent_code)
    const treeData = res.data
    
    // 转换为树形结构显示
    bomTreeData.value = treeData.map(item => formatTreeNode(item))
    treeDialogVisible.value = true
  } catch (error) {
    ElMessage.error('加载BOM树失败')
  }
}

const formatTreeNode = (node) => {
  return {
    label: `${node.child_code} - ${node.material_name}`,
    quantity: node.quantity,
    current_stock: node.current_stock || 0,
    child_code: node.child_code,
    children: node.children ? node.children.map(formatTreeNode) : []
  }
}

const handleAdd = () => {
  isEdit.value = false
  dialogTitle.value = '新增BOM'
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  dialogTitle.value = '编辑BOM'
  Object.assign(form, row)
  dialogVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定删除此BOM记录？', '提示', {
    type: 'warning'
  }).then(async () => {
    try {
      await deleteBOM(row.bom_id)
      ElMessage.success('删除成功')
      loadBOMs()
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
        await updateBOM(form.bom_id, form)
        ElMessage.success('更新成功')
      } else {
        await createBOM(form)
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadBOMs()
    } catch (error) {
      ElMessage.error(isEdit.value ? '更新失败' : '创建失败')
    }
  })
}

const resetSearch = () => {
  searchForm.parent_code = ''
  searchForm.is_active = null
  loadBOMs()
}

onMounted(() => {
  loadBOMs()
})
</script>

<style scoped>
.tree-node {
  display: flex;
  align-items: center;
}
</style>

