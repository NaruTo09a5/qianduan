<template>
  <div class="elder-service-packages">
    
    <!-- 服务套餐列表 -->
    <div class="service-packages-section">
      <el-card class="packages-card">
        <template #header>
          <div class="card-header">
            <el-icon><DataAnalysis /></el-icon>
            <span>服务套餐列表</span>
          </div>
        </template>
        <div class="packages-list">
          <el-card
            v-for="pkg in servicePackages"
            :key="pkg.id"
            class="package-item"
            :class="{ active: selectedPackageId === pkg.id }"
            @click="selectPackage(pkg.id)"
          >
            <div class="package-header">
              <div class="package-title">
                <h3>{{ pkg.name }}</h3>
                <span class="package-code">{{ pkg.code }}</span>
              </div>
              <div class="package-price">
                ¥{{ pkg.price }}/月
              </div>
            </div>
            <div class="package-description">
              {{ pkg.description }}
            </div>
            <div class="package-features">
              <div class="feature-item" v-for="(feature, index) in pkg.features.slice(0, 3)" :key="index">
                <el-icon class="feature-icon"><Check /></el-icon>
                <span>{{ feature }}</span>
              </div>
              <div v-if="pkg.features.length > 3" class="feature-more">
                +{{ pkg.features.length - 3 }} 更多服务
              </div>
            </div>
            <div class="package-actions">
              <el-button type="primary" size="small" @click.stop="orderService(pkg)">
                <el-icon><ShoppingCart /></el-icon>
                立即订购
              </el-button>
              <el-button size="small" @click.stop="viewDetails(pkg)">
                <el-icon><View /></el-icon>
                查看详情
              </el-button>
            </div>
          </el-card>
        </div>
      </el-card>
    </div>
    
    <!-- 服务套餐详情 -->
    <div v-if="selectedPackage" class="service-package-detail-section">
      <el-card class="detail-card">
        <template #header>
          <div class="card-header">
            <el-icon><View /></el-icon>
            <span>{{ selectedPackage.name }} - 详细信息</span>
          </div>
        </template>
        <div class="detail-content">
          <div class="detail-basic">
            <div class="detail-item">
              <span class="detail-label">服务名称：</span>
              <span class="detail-value">{{ selectedPackage.name }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">套餐代码：</span>
              <span class="detail-value">{{ selectedPackage.code }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">服务价格：</span>
              <span class="detail-value price">{{ selectedPackage.price }} 元/月</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">服务状态：</span>
              <span class="detail-value status" :class="selectedPackage.status === 'ACTIVE' ? 'status-active' : 'status-inactive'">
                {{ selectedPackage.status === 'ACTIVE' ? '可用' : '不可用' }}
              </span>
            </div>
          </div>
          
          <div class="detail-description">
            <h4>服务描述</h4>
            <p>{{ selectedPackage.description }}</p>
          </div>
          
          <div class="detail-features">
            <h4>服务内容</h4>
            <div class="features-grid">
              <div class="feature-item" v-for="(feature, index) in selectedPackage.features" :key="index">
                <el-icon class="feature-icon"><Check /></el-icon>
                <span>{{ feature }}</span>
              </div>
            </div>
          </div>
          
          <div class="detail-actions">
            <el-button type="primary" size="large" @click="orderService(selectedPackage)">
              <el-icon><ShoppingCart /></el-icon>
              立即订购此服务
            </el-button>
            <el-button size="large" @click="closePackageDetails">
              <el-icon><Close /></el-icon>
              关闭详情
            </el-button>
          </div>
        </div>
      </el-card>
    </div>
    
    <!-- 我的服务 -->
    <div class="my-services-section">
      <el-card class="my-services-card">
        <template #header>
          <div class="card-header">
            <el-icon><Ticket /></el-icon>
            <span>我的服务</span>
          </div>
        </template>
        <div v-if="myServices.length > 0" class="services-list">
          <el-card
            v-for="service in myServices"
            :key="service.id"
            class="service-item"
          >
            <div class="service-header">
              <div class="service-info">
                <h3>{{ service.serviceName || '服务名称' }}</h3>
                <span class="service-period">{{ service.startDate }} 至 {{ service.endDate }}</span>
              </div>
              <div class="service-status" :class="getServiceStatusClass(service.status)">
                {{ getServiceStatusText(service.status) }}
              </div>
            </div>
            <div class="service-details">
              <div class="detail-item">
                <span class="detail-label">服务价格：</span>
                <span class="detail-value">{{ service.price }} 元/月</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">服务时长：</span>
                <span class="detail-value">{{ service.duration }} 个月</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">订单号：</span>
                <span class="detail-value">{{ service.orderNo }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">购买日期：</span>
                <span class="detail-value">{{ service.purchaseDate }}</span>
              </div>
            </div>
            <div class="service-actions">
              <el-button size="small" @click="viewServiceDetails(service)">
                <el-icon><View /></el-icon>
                查看详情
              </el-button>
              <el-button size="small" type="warning" @click="renewService(service)" v-if="service.status === 'ACTIVE'">
                <el-icon><Refresh /></el-icon>
                续费
              </el-button>
            </div>
          </el-card>
        </div>
        <div v-else class="no-services">
          <el-empty description="您还没有购买服务" />
          <el-button type="primary" style="margin-top: 20px" @click="scrollToPackages">
            <el-icon><ShoppingCart /></el-icon>
            去购买服务
          </el-button>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ShoppingCart,
  View,
  Check,
  Ticket,
  Refresh,
  Close,
  DataAnalysis
} from '@element-plus/icons-vue'

// 服务套餐相关状态
const selectedPackageId = ref(null)
const selectedPackage = ref(null)
const servicePackages = ref([])
const currentUser = ref(null)
const myServices = ref([])

// 服务套餐相关方法
const selectPackage = (packageId) => {
  selectedPackageId.value = packageId
  selectedPackage.value = servicePackages.value.find(pkg => pkg.id === packageId)
}

const viewDetails = (pkg) => {
  selectedPackageId.value = pkg.id
  selectedPackage.value = pkg
  ElMessage.info('查看服务套餐详情')
}

const closePackageDetails = () => {
  selectedPackageId.value = null
  selectedPackage.value = null
}

const orderService = async (pkg) => {
  try {
    // 检查用户ID是否存在
    if (!currentUser.value?.id) {
      ElMessage.error('请先登录以订购服务')
      return
    }
    
    await ElMessageBox.confirm(
      `确定要订购 ${pkg.name} 服务吗？价格为 ${pkg.price} 元/月`,
      '订购确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 调用后端API创建服务购买记录
    const response = await fetch('http://localhost:8990/api/service/purchase', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        residentId: currentUser.value.id,
        residentName: currentUser.value.realName,
        roomNumber: currentUser.value.roomNumber || '',
        bedNumber: currentUser.value.bedNumber || '',
        serviceId: pkg.id,
        serviceName: pkg.name,
        serviceLevel: pkg.level,
        price: pkg.price
      })
    })

    const data = await response.json()

    if (data.success) {
      ElMessage.success('服务订购成功')
      // 重新获取服务购买记录
      await fetchMyServices()
    } else {
      throw new Error(data.message || '服务订购失败')
    }
  } catch (error) {
    console.error('服务订购失败:', error)
    if (error.message !== '取消') {
      ElMessage.error('服务订购失败')
    } else {
      ElMessage.info('已取消订购')
    }
  }
}

const viewServiceDetails = (service) => {
  ElMessage.info('查看服务详情')
}

const renewService = async (service) => {
  try {
    // 检查用户ID是否存在
    if (!currentUser.value?.id) {
      ElMessage.error('请先登录以续费服务')
      return
    }
    
    await ElMessageBox.confirm(
      `确定要续费 ${service.serviceName || service.nursingLevelName} 服务吗？`,
      '续费确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    // 调用后端API创建服务购买记录（续费）
    const response = await fetch('http://localhost:8990/api/service/purchase', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        residentId: currentUser.value.id,
        residentName: currentUser.value.realName,
        roomNumber: currentUser.value.roomNumber || '',
        bedNumber: currentUser.value.bedNumber || '',
        serviceId: service.serviceId || service.id,
        serviceName: service.serviceName || service.nursingLevelName,
        serviceLevel: service.serviceLevel || '基础',
        price: service.price
      })
    })

    const data = await response.json()

    if (data.success) {
      ElMessage.success('服务续费成功')
      // 重新获取服务购买记录
      await fetchMyServices()
    } else {
      throw new Error(data.message || '服务续费失败')
    }
  } catch (error) {
    console.error('服务续费失败:', error)
    if (error.message !== '取消') {
      ElMessage.error('服务续费失败')
    } else {
      ElMessage.info('已取消续费')
    }
  }
}

const getServiceStatusClass = (status) => {
  switch (status) {
    case 'ACTIVE':
      return 'status-active'
    case 'COMPLETED':
      return 'status-completed'
    case 'EXPIRED':
      return 'status-expired'
    default:
      return 'status-default'
  }
}

const getServiceStatusText = (status) => {
  switch (status) {
    case 'ACTIVE':
      return '使用中'
    case 'COMPLETED':
      return '已完成'
    case 'EXPIRED':
      return '已过期'
    default:
      return '未知状态'
  }
}

const scrollToPackages = () => {
  const packagesSection = document.querySelector('.packages-list')
  if (packagesSection) {
    packagesSection.scrollIntoView({ behavior: 'smooth' })
  }
}


const fetchServicePackages = async () => {
  try {
    // 调用后端API获取服务套餐数据
    const response = await fetch('http://localhost:8990/api/service/packages')
    const data = await response.json()
    
    if (data.success) {
      // 处理后端返回的数据格式，转换为前端需要的格式
      servicePackages.value = data.data.list.map(pkg => {
        // 解析features字段，处理不同格式
        let features = [];
        if (pkg.features) {
          // 处理包含"+"的情况，例如"基础套餐+每日助浴、康复训练"
          if (pkg.features.includes('+')) {
            const parts = pkg.features.split('+');
            // 基础套餐部分
            if (parts[0].includes('、')) {
              features = features.concat(parts[0].split('、'));
            } else {
              features.push(parts[0]);
            }
            // 额外服务部分
            if (parts.length > 1 && parts[1].includes('、')) {
              features = features.concat(parts[1].split('、'));
            } else if (parts.length > 1) {
              features.push(parts[1]);
            }
          } else if (pkg.features.includes('、')) {
            // 普通逗号分隔的情况
            features = pkg.features.split('、');
          } else {
            // 单个服务的情况
            features.push(pkg.features);
          }
        }
        
        return {
          id: pkg.id,
          code: `SP-${String(pkg.id).padStart(3, '0')}`,
          name: pkg.name,
          level: pkg.level,
          price: pkg.price ? Number(pkg.price) : 0,
          status: pkg.enabled ? 'ACTIVE' : 'INACTIVE',
          description: pkg.description || '暂无描述',
          features: features
        };
      })
    } else {
      throw new Error(data.message || '获取服务套餐失败')
    }
  } catch (error) {
    console.error('获取服务套餐失败:', error)
    ElMessage.error('获取服务套餐失败')
  }
}

// 从后端API获取老人购买的服务套餐
const fetchMyServices = async () => {
  try {
    // 检查用户ID是否存在
    if (!currentUser.value?.id) {
      ElMessage.warning('请先登录以获取个人服务信息')
      return
    }
    
    // 调用后端API获取服务购买记录，传递当前老人的ID
    const response = await fetch(`http://localhost:8990/api/service/purchase/records?residentId=${currentUser.value.id}`)
    const data = await response.json()
    
    if (data.success) {
      // 处理后端返回的数据格式，转换为前端需要的格式
      myServices.value = data.data.list.map(record => ({
        id: record.id,
        serviceId: record.serviceId,
        serviceName: record.serviceName,
        startDate: record.startDate,
        endDate: record.endDate,
        price: record.price ? Number(record.price) : 0,
        duration: record.duration || 1,
        status: record.statusText === '正在生效' ? 'ACTIVE' : 'EXPIRED',
        orderNo: record.orderNo,
        purchaseDate: record.purchaseDate
      }))
    } else {
      throw new Error(data.message || '获取我的服务失败')
    }
  } catch (error) {
    console.error('获取我的服务失败:', error)
    ElMessage.error('获取我的服务失败')
  }
}

// 获取当前登录用户信息
const fetchCurrentUser = async () => {
  try {
    // 从localStorage获取当前登录用户信息
    const residentId = localStorage.getItem('residentId')
    const residentName = localStorage.getItem('residentName')
    const userName = localStorage.getItem('name')
    
    if (residentId) {
      // 如果localStorage中有老人信息，直接使用
      currentUser.value = {
        id: parseInt(residentId),
        realName: residentName || userName || '未知用户',
        roomNumber: '',
        bedNumber: ''
      }
      console.log('获取到的用户信息:', currentUser.value)
    } else {
      // 提示用户登录
      ElMessage.error('请先登录以获取个人服务信息')
      // 创建空用户信息
      currentUser.value = {
        id: null,
        realName: '未知用户',
        roomNumber: '',
        bedNumber: ''
      }
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
    ElMessage.error('获取用户信息失败')
    // 失败时使用空用户信息
    currentUser.value = {
      id: null,
      realName: '未知用户',
      roomNumber: '',
      bedNumber: ''
    }
  }
}

onMounted(async () => {
  // 初始化加载数据
  await fetchCurrentUser()
  await fetchServicePackages()
  await fetchMyServices()
})
</script>

<style scoped>
.elder-service-packages {
  padding: 20px;
}

/* 服务套餐相关样式 */
.service-packages-section {
  margin-bottom: 30px;
}

.packages-card {
  border-radius: var(--border-radius);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.packages-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.package-item {
  border-radius: var(--border-radius);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  cursor: pointer;
  transition: all 0.3s ease;
}

.package-item:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.package-item.active {
  border: 2px solid var(--primary-color);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.package-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.package-title h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.package-code {
  font-size: 12px;
  color: var(--text-secondary);
  background-color: var(--bg-primary);
  padding: 2px 8px;
  border-radius: 10px;
}

.package-price {
  font-size: 20px;
  font-weight: 600;
  color: var(--primary-color);
}

.package-description {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.5;
  margin-bottom: 16px;
}

.package-features {
  margin-bottom: 20px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
  color: var(--text-primary);
}

.feature-icon {
  color: #67c23a;
  font-size: 16px;
  margin-top: 2px;
}

.feature-more {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.package-actions {
  display: flex;
  gap: 10px;
}

.service-package-detail-section {
  margin-bottom: 30px;
}

.detail-card {
  border-radius: var(--border-radius);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.detail-content {
  margin-top: 20px;
}

.detail-basic {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
  margin-bottom: 30px;
  padding: 20px;
  background-color: var(--bg-primary);
  border-radius: var(--border-radius);
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.detail-value {
  font-size: 16px;
  font-weight: 500;
  color: var(--text-primary);
}

.detail-value.price {
  color: var(--primary-color);
}

.detail-value.status {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 14px;
}

.status-active {
  background-color: #f0f9eb;
  color: #67c23a;
}

.status-inactive {
  background-color: #fef0f0;
  color: #f56c6c;
}

.detail-description {
  margin-bottom: 30px;
}

.detail-description h4 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.detail-description p {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin: 0;
}

.detail-features {
  margin-bottom: 30px;
}

.detail-features h4 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 12px;
}

.detail-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.my-services-section {
  margin-bottom: 30px;
}

.my-services-card {
  border-radius: var(--border-radius);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.services-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 20px;
}

.service-item {
  border-radius: var(--border-radius);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.service-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.service-info h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.service-period {
  font-size: 12px;
  color: var(--text-secondary);
}

.service-status {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 10px;
  font-weight: 500;
}

.status-completed {
  background-color: #f0f9eb;
  color: #67c23a;
}

.status-active {
  background-color: #ecf5ff;
  color: #409eff;
}

.status-expired {
  background-color: #f5f7fa;
  color: #909399;
}

.service-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
  padding: 16px;
  background-color: var(--bg-primary);
  border-radius: var(--border-radius);
}

.service-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.no-services {
  text-align: center;
  padding: 40px 0;
}

@media (max-width: 768px) {
  .elder-service-packages {
    padding: 10px;
  }
  
  .packages-list {
    grid-template-columns: 1fr;
  }
  
  .package-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .detail-basic {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
  }
  
  .detail-actions {
    flex-direction: column;
  }
  
  .service-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .service-details {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  
  .service-actions {
    flex-direction: column;
  }
}
</style>