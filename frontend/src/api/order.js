import request from '@/utils/request'

// 上传订单文件
export const uploadOrder = (formData) => {
  return request({
    url: '/orders/upload',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// 确认订单
export const confirmOrder = (data) => {
  return request({
    url: '/orders/confirm',
    method: 'post',
    data
  })
}

// 获取所有订单
export const getOrders = (params) => {
  return request({
    url: '/orders',
    method: 'get',
    params
  })
}

// 删除订单
export const deleteOrder = (id) => {
  return request({
    url: `/orders/${id}`,
    method: 'delete'
  })
}

