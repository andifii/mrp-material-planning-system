import request from '@/utils/request'

// 获取数据看板
export const getDashboard = () => {
  return request({
    url: '/dashboard',
    method: 'get'
  })
}

// 获取库存趋势
export const getInventoryTrend = (params) => {
  return request({
    url: '/dashboard/inventory-trend',
    method: 'get',
    params
  })
}

// 获取缺料报告
export const getShortageReport = () => {
  return request({
    url: '/dashboard/shortage-report',
    method: 'get'
  })
}

