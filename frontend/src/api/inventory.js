import request from '@/utils/request'

// 获取出入库流水
export const getTransactions = (params) => {
  return request({
    url: '/inventory/transactions',
    method: 'get',
    params
  })
}

// 创建出入库记录
export const createTransaction = (data) => {
  return request({
    url: '/inventory/transactions',
    method: 'post',
    data
  })
}

// 获取库存汇总
export const getInventorySummary = (params) => {
  return request({
    url: '/inventory/summary',
    method: 'get',
    params
  })
}

// 库存盘点
export const stockCheck = (data) => {
  return request({
    url: '/inventory/stock-check',
    method: 'post',
    data
  })
}

