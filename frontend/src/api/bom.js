import request from '@/utils/request'

// 获取所有 BOM
export const getBOMs = (params) => {
  return request({
    url: '/bom',
    method: 'get',
    params
  })
}

// 获取 BOM 树
export const getBOMTree = (parentCode) => {
  return request({
    url: `/bom/tree/${parentCode}`,
    method: 'get'
  })
}

// 创建 BOM
export const createBOM = (data) => {
  return request({
    url: '/bom',
    method: 'post',
    data
  })
}

// 更新 BOM
export const updateBOM = (id, data) => {
  return request({
    url: `/bom/${id}`,
    method: 'put',
    data
  })
}

// 删除 BOM
export const deleteBOM = (id) => {
  return request({
    url: `/bom/${id}`,
    method: 'delete'
  })
}

// 批量导入 BOM
export const importBOM = (bomList) => {
  return request({
    url: '/bom/import',
    method: 'post',
    data: { bomList }
  })
}

