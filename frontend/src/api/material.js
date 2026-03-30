import request from '@/utils/request'

// 获取所有物料
export const getMaterials = (params) => {
  return request({
    url: '/materials',
    method: 'get',
    params
  })
}

// 获取物料详情
export const getMaterialById = (code) => {
  return request({
    url: `/materials/${code}`,
    method: 'get'
  })
}

// 创建物料
export const createMaterial = (data) => {
  return request({
    url: '/materials',
    method: 'post',
    data
  })
}

// 更新物料
export const updateMaterial = (code, data) => {
  return request({
    url: `/materials/${code}`,
    method: 'put',
    data
  })
}

// 删除物料
export const deleteMaterial = (code) => {
  return request({
    url: `/materials/${code}`,
    method: 'delete'
  })
}

// 获取库存预警
export const getStockAlerts = () => {
  return request({
    url: '/materials/alerts',
    method: 'get'
  })
}

