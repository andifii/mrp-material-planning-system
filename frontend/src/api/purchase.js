import request from '@/utils/request'

// 获取采购单
export const getPurchaseOrders = (params) => {
  return request({
    url: '/purchase',
    method: 'get',
    params
  })
}

// 创建采购单
export const createPurchaseOrder = (data) => {
  return request({
    url: '/purchase',
    method: 'post',
    data
  })
}

// 更新采购单状态
export const updatePurchaseOrderStatus = (poNumber, status) => {
  return request({
    url: `/purchase/${poNumber}/status`,
    method: 'patch',
    data: { status }
  })
}

// 删除采购单
export const deletePurchaseOrder = (poNumber) => {
  return request({
    url: `/purchase/${poNumber}`,
    method: 'delete'
  })
}

// 获取近期到货
export const getUpcomingDeliveries = (params) => {
  return request({
    url: '/purchase/upcoming',
    method: 'get',
    params
  })
}

// 获取采购建议
export const getPurchaseSuggestions = (params) => {
  return request({
    url: '/purchase/suggestions',
    method: 'get',
    params
  })
}

