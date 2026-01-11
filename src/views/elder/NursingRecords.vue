<template>
  <div class="elder-nursing-records">
    
    
    <!-- 护理记录列表 -->
    <div class="records-section">
      <el-card class="records-card">
        <template #header>
          <div class="card-header">
            <el-icon><Document /></el-icon>
            <span>护理记录列表</span>
          </div>
        </template>
        <div class="records-table">
          <el-table
            :data="nursingRecords"
            style="width: 100%"
            @row-click="viewRecordDetails"
          >
            <el-table-column prop="recordTime" label="护理时间" width="180"></el-table-column>
            <el-table-column prop="contentName" label="护理内容" min-width="150"></el-table-column>
            <el-table-column prop="nurseName" label="护理人员" width="120"></el-table-column>

            <el-table-column label="护理状态" width="100">
              <template #default="scope">
                <el-tag :type="getTagType(scope.row.status)">
                  {{ getStatusText(scope.row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="scope">
                <el-button size="small" @click.stop="viewRecordDetails(scope.row)">
                  <el-icon><View /></el-icon>
                  详情
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        <div class="pagination" v-if="total > 0">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          ></el-pagination>
        </div>
      </el-card>
    </div>
    
    <!-- 护理记录详情 -->
    <el-dialog
      v-model="dialogVisible"
      :title="selectedRecord ? '护理记录详情' : '护理记录'"
      width="70%"
    >
      <div v-if="selectedRecord" class="record-details">
        <div class="detail-section">
          <h4>基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">护理内容：</span>
              <span class="detail-value">{{ selectedRecord.contentName }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">护理时间：</span>
              <span class="detail-value">{{ selectedRecord.recordTime }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">护理人员：</span>
              <span class="detail-value">{{ selectedRecord.nurseName }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">护理状态：</span>
              <span class="detail-value status" :class="selectedRecord.status === 'COMPLETED' ? 'status-completed' : 'status-pending'">
                {{ getStatusText(selectedRecord.status) }}
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">预计时长：</span>
              <span class="detail-value">{{ selectedRecord.estimatedDuration }} 分钟</span>
            </div>
            
          </div>
        </div>
        
        <div class="detail-section" v-if="selectedRecord.description">
          <h4>护理描述</h4>
          <p class="detail-description">{{ selectedRecord.description }}</p>
        </div>
        
        <div class="detail-section" v-if="selectedRecord.notes">
          <h4>护理备注</h4>
          <p class="detail-notes">{{ selectedRecord.notes }}</p>
        </div>
        
        <div class="detail-section" v-if="selectedRecord.nurseEvaluation">
          <h4>护理人员评价</h4>
          <div class="evaluation-card">
            <div class="evaluation-header">
              <span class="evaluation-nurse">{{ selectedRecord.nurseName }}</span>
              <span class="evaluation-date">{{ selectedRecord.evaluationDate }}</span>
            </div>
            <div class="evaluation-content">{{ selectedRecord.nurseEvaluation }}</div>
          </div>
        </div>
        
        <div class="detail-section" v-if="selectedRecord.serviceRating">
          <h4>服务评价</h4>
          <div class="rating-card">
            <div class="rating-header">
              <span class="rating-title">服务满意度</span>
              <div class="rating-stars">
                <el-rate v-model="selectedRecord.serviceRating" disabled show-score text-color="#ff9900"></el-rate>
              </div>
            </div>
            <div class="rating-content" v-if="selectedRecord.serviceComment">
              {{ selectedRecord.serviceComment }}
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Document,
  View
} from '@element-plus/icons-vue'

// 导入护理记录相关API
import { getNursingRecords, getNursingRecordDetail } from '@/api/nursing'

const currentPage = ref(1)
const pageSize = ref(10)
const dialogVisible = ref(false)
const selectedRecord = ref(null)
const nursingRecords = ref([])
const loading = ref(false)
const total = ref(0)

// 获取护理记录列表
const fetchNursingRecords = async () => {
  loading.value = true
  try {
    // 从localStorage获取老人信息
    let residentId = localStorage.getItem('residentId') || localStorage.getItem('userId') || ''
    
    console.log('获取到的用户ID:', residentId)
    
    // 如果没有获取到老人ID，提示用户登录
    if (!residentId) {
      ElMessage.error('请先登录以获取个人护理记录')
      return
    }
    
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value,
      residentId: residentId
    }
    
    const response = await getNursingRecords(params)
    if (response.data && response.data.success) {
      // 处理后端返回的数据，确保格式正确
      const records = response.data.data.list || []
      
      // 转换格式，不需要再过滤，因为后端已经根据residentId返回了当前老人的记录
      nursingRecords.value = records.map(record => ({
        id: record.id,
        contentName: record.nursingContent,
        recordTime: new Date(record.executeTime).toISOString().split('T')[0], // 只显示日期，不显示时间
        nurseName: record.executor,
        estimatedDuration: 0,
        status: record.completed === 1 ? 'COMPLETED' : 'PENDING',
        description: record.remark || '',
        notes: '',
        nurseEvaluation: '',
        evaluationDate: '',
        serviceRating: 0,
        serviceComment: ''
      }))
      total.value = records.length
    } else {
      ElMessage.error('获取护理记录失败')
    }
  } catch (error) {
    ElMessage.error('获取护理记录失败')
    console.error('获取护理记录失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  fetchNursingRecords()
}

const handleCurrentChange = (current) => {
  currentPage.value = current
  fetchNursingRecords()
}

const viewRecordDetails = async (record) => {
  try {
    const response = await getNursingRecordDetail(record.id)
    if (response.data && response.data.success) {
      const recordData = response.data.data
      selectedRecord.value = {
        id: recordData.id,
        contentName: recordData.nursingContent,
        recordTime: new Date(recordData.executeTime).toISOString().split('T')[0], // 只显示日期，不显示时间
        nurseName: recordData.executor,
        estimatedDuration: 0,
        status: recordData.completed === 1 ? 'COMPLETED' : 'PENDING',
        description: recordData.remark || '',
        notes: '',
        nurseEvaluation: '',
        evaluationDate: '',
        serviceRating: 0,
        serviceComment: ''
      }
      dialogVisible.value = true
    } else {
      ElMessage.error('获取护理记录详情失败')
    }
  } catch (error) {
    ElMessage.error('获取护理记录详情失败')
    console.error('获取护理记录详情失败:', error)
  }
}

const getTagType = (status) => {
  switch (status) {
    case 'COMPLETED':
      return 'success'
    case 'PENDING':
      return 'primary'
    case 'CANCELLED':
      return 'danger'
    default:
      return 'info'
  }
}

const getStatusText = (status) => {
  switch (status) {
    case 'COMPLETED':
      return '已完成'
    case 'PENDING':
      return '待执行'
    case 'CANCELLED':
      return '已取消'
    default:
      return '未知'
  }
}

onMounted(() => {
  // 初始化加载数据
  fetchNursingRecords()
})
</script>

<style scoped>
.elder-nursing-records {
  padding: 20px;
}

.page-header {
  margin-bottom: 30px;
}

.page-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.page-header p {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
}

.records-section {
  margin-bottom: 30px;
}

.records-card {
  border-radius: var(--border-radius);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 500;
}

.records-table {
  margin: 20px 0;
}

.pagination {
  margin-top: 20px;
  text-align: right;
}

.record-details {
  padding: 20px 0;
}

.detail-section {
  margin-bottom: 30px;
}

.detail-section h4 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-color);
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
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

.detail-value.status {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 14px;
}

.status-completed {
  background-color: #f0f9eb;
  color: #67c23a;
}

.status-pending {
  background-color: #ecf5ff;
  color: #409eff;
}

.detail-description {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
  padding: 16px;
  background-color: var(--bg-primary);
  border-radius: var(--border-radius);
}

.detail-notes {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
  padding: 16px;
  background-color: var(--bg-primary);
  border-radius: var(--border-radius);
}

.evaluation-card {
  padding: 16px;
  background-color: var(--bg-primary);
  border-radius: var(--border-radius);
}

.evaluation-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.evaluation-nurse {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.evaluation-date {
  font-size: 12px;
  color: var(--text-secondary);
}

.evaluation-content {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
}

.rating-card {
  padding: 16px;
  background-color: var(--bg-primary);
  border-radius: var(--border-radius);
}

.rating-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.rating-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.rating-content {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

@media (max-width: 768px) {
  .elder-nursing-records {
    padding: 10px;
  }
  
  .page-header h2 {
    font-size: 20px;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
  
  .evaluation-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .rating-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}
</style>