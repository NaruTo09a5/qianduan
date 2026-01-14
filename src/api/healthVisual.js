import request from '@/utils/request'

// 体温
export const getTemperature = (residentId) =>
  request.get(`/health-visual/temperature/${residentId}`)

// 血压
export const getBloodPressure = (residentId) =>
  request.get(`/health-visual/blood-pressure/${residentId}`)

// 血氧
export const getBloodOxygen = (residentId) =>
  request.get(`/health-visual/blood-oxygen/${residentId}`)

// 血糖
export const getBloodSugar = (residentId) =>
  request.get(`/health-visual/blood-sugar/${residentId}`)

// 心率
export const getHeartRate = (residentId) =>
  request.get(`/health-visual/heart-rate/${residentId}`)

// 睡眠
export const getSleep = (residentId) =>
  request.get(`/health-visual/sleep/${residentId}`)