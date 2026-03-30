<template>
  <div class="page-container">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>用户管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon> 新增用户
          </el-button>
        </div>
      </template>
      
      <el-table :data="userList" v-loading="loading" border stripe>
        <el-table-column prop="user_id" label="ID" width="70" />
        <el-table-column prop="username" label="用户名" width="150" />
        <el-table-column prop="real_name" label="真实姓名" width="150" />
        <el-table-column label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="getRoleType(row.role)" size="small">
              {{ getRoleText(row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-switch
              v-model="row.is_active"
              :active-value="1"
              :inactive-value="0"
              @change="handleStatusChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="权限说明" min-width="300">
          <template #default="{ row }">
            <el-text size="small" type="info">{{ getRolePermission(row.role) }}</el-text>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    
    <!-- 新增用户对话框 -->
    <el-dialog v-model="dialogVisible" title="新增用户" width="500px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="登录用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" placeholder="登录密码" show-password />
        </el-form-item>
        <el-form-item label="真实姓名" prop="real_name">
          <el-input v-model="form.real_name" placeholder="真实姓名" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" style="width: 100%;">
            <el-option label="系统管理员 (Admin)" value="admin" />
            <el-option label="计划专员 (Planner)" value="planner" />
            <el-option label="库管员 (Warehouse)" value="warehouse" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-alert
            :title="getRolePermission(form.role)"
            type="info"
            :closable="false"
            show-icon
          />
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
import { getUserList, createUser, updateUserStatus } from '@/api/auth'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const dialogVisible = ref(false)
const userList = ref([])
const formRef = ref()

const form = reactive({
  username: '',
  password: '',
  real_name: '',
  role: 'planner'
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

const loadUsers = async () => {
  loading.value = true
  try {
    const res = await getUserList()
    userList.value = res.data
  } catch (error) {
    ElMessage.error('加载用户列表失败')
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await createUser(form)
      ElMessage.success('用户创建成功')
      dialogVisible.value = false
      loadUsers()
      
      // 重置表单
      form.username = ''
      form.password = ''
      form.real_name = ''
      form.role = 'planner'
    } catch (error) {
      ElMessage.error('创建失败')
    }
  })
}

const handleStatusChange = async (row) => {
  try {
    await updateUserStatus(row.user_id, row.is_active)
    ElMessage.success('状态更新成功')
  } catch (error) {
    ElMessage.error('更新失败')
    row.is_active = row.is_active === 1 ? 0 : 1
  }
}

const getRoleType = (role) => {
  const types = {
    admin: 'danger',
    planner: 'primary',
    warehouse: 'success'
  }
  return types[role] || 'info'
}

const getRoleText = (role) => {
  const texts = {
    admin: '管理员',
    planner: '计划专员',
    warehouse: '库管员'
  }
  return texts[role] || role
}

const getRolePermission = (role) => {
  const permissions = {
    admin: '拥有全系统最高权限，可管理物料、BOM、用户等所有模块',
    planner: '可上传订单、运行MRP计算、管理采购单，查看全局数据看板',
    warehouse: '仅可操作库存出入库登记和查看库存台账'
  }
  return permissions[role] || ''
}

onMounted(() => {
  loadUsers()
})
</script>

