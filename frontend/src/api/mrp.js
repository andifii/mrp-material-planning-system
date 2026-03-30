import request from '@/utils/request'

// MRP 计算
export const calculateMRP = (data) => {
  return request({
    url: '/mrp/calculate',
    method: 'post',
    data
  })
}

// 获取 MRP 结果
export const getMRPResults = (params) => {
  return request({
    url: '/mrp/results',
    method: 'get',
    params
  })
}

// 获取项目齐套率
export const getProjectKitRate = (projectCode) => {
  return request({
    url: `/mrp/project/${projectCode}/kit-rate`,
    method: 'get'
  })
}

// 获取物料关联项目
export const getMaterialProjects = (materialCode) => {
  return request({
    url: `/mrp/material/${materialCode}/projects`,
    method: 'get'
  })
}

