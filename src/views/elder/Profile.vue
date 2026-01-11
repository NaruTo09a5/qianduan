<template>
  <div class="profile-container">
    <div class="profile-header">
  </div>

    <el-card shadow="hover" class="profile-card">
      <div class="profile-content">
        <h3 class="section-title">基础信息</h3>
        <el-form
          ref="personalInfoFormRef"
          :model="personalInfoForm"
          :rules="personalInfoRules"
          label-width="120px"
          size="large"
        >
          <div class="form-row">
            <el-form-item label="老人姓名" prop="name" class="form-item">
              <el-input v-model="personalInfoForm.name" placeholder="请输入老人姓名" />
            </el-form-item>
            <el-form-item label="身份证号" prop="idCard" class="form-item">
              <el-input
                v-model="personalInfoForm.idCard"
                placeholder="请输入身份证号"
                @input="handleIdCardInput"
              />
            </el-form-item>
          </div>
          
          <div class="form-row">
            <el-form-item label="性别" prop="gender" class="form-item">
              <el-select v-model="personalInfoForm.gender" placeholder="请选择性别" style="width: 100%">
                <el-option label="男" value="男" />
                <el-option label="女" value="女" />
              </el-select>
            </el-form-item>
            <el-form-item label="年龄" prop="age" class="form-item">
              <el-input v-model="personalInfoForm.age" type="number" placeholder="请输入年龄" />
            </el-form-item>
          </div>
          
          <div class="form-row">
            <el-form-item label="联系电话" prop="phone" class="form-item">
              <el-input v-model="personalInfoForm.phone" placeholder="请输入联系电话" />
            </el-form-item>
            <el-form-item label="紧急联系人" prop="emergencyContact" class="form-item">
              <el-input v-model="personalInfoForm.emergencyContact" placeholder="请输入紧急联系人" />
            </el-form-item>
          </div>
          
          <div class="form-row">
            <el-form-item label="紧急联系电话" prop="emergencyPhone" class="form-item">
              <el-input v-model="personalInfoForm.emergencyPhone" placeholder="请输入紧急联系电话" />
            </el-form-item>
            <el-form-item label="入住日期" prop="entryDate" class="form-item">
              <el-date-picker
                v-model="personalInfoForm.entryDate"
                type="date"
                placeholder="选择入住日期"
                style="width: 100%"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
          </div>
          
          <div class="form-row">
            <el-form-item label="房间号" prop="roomNumber" class="form-item">
              <el-select v-model="personalInfoForm.roomNumber" placeholder="请选择房间号" @change="handleRoomChange" style="width: 100%" :loading="loadingRooms">
                <el-option
                  v-for="room in roomList"
                  :key="room.roomNumber"
                  :label="room.roomNumber"
                  :value="room.roomNumber"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="床位号" prop="bedNumber" class="form-item">
              <el-select v-model="personalInfoForm.bedNumber" placeholder="请选择床位号" style="width: 100%" :loading="loadingBeds">
                <el-option
                  v-for="bed in availableBeds"
                  :key="bed.bedNumber"
                  :label="bed.bedLetter"
                  :value="bed.bedNumber"
                />
              </el-select>
            </el-form-item>
          </div>
          
          <h3 class="section-title">健康信息</h3>
          <div class="health-info-table">
            <el-table :data="[personalInfoForm]" style="width: 100%" border>
              <el-table-column prop="height" label="身高(cm)" width="120">
                <template #default="scope">
                  <el-input v-model="scope.row.height" type="number" placeholder="请输入身高" style="width: 100%" />
                </template>
              </el-table-column>
              <el-table-column prop="weight" label="体重(kg)" width="120">
                <template #default="scope">
                  <el-input v-model="scope.row.weight" type="number" placeholder="请输入体重" style="width: 100%" />
                </template>
              </el-table-column>
              <el-table-column prop="bloodType" label="血型" width="120">
                <template #default="scope">
                  <el-select v-model="scope.row.bloodType" placeholder="请选择血型" style="width: 100%">
                    <el-option label="A型" value="A型" />
                    <el-option label="B型" value="B型" />
                    <el-option label="AB型" value="AB型" />
                    <el-option label="O型" value="O型" />
                    <el-option label="其他" value="其他" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column prop="medicalHistory" label="既往病史">
                <template #default="scope">
                  <el-input
                    v-model="scope.row.medicalHistory"
                    type="textarea"
                    :rows="2"
                    placeholder="无"
                    style="width: 100%"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="allergyHistory" label="过敏史">
                <template #default="scope">
                  <el-input
                    v-model="scope.row.allergyHistory"
                    type="textarea"
                    :rows="2"
                    placeholder="无"
                    style="width: 100%"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="healthStatus" label="健康状况">
                <template #default="scope">
                  <el-input
                    v-model="scope.row.healthStatus"
                    type="textarea"
                    :rows="2"
                    placeholder="例如：行动不便，需轮椅辅助"
                    style="width: 100%"
                  />
                </template>
              </el-table-column>
            </el-table>
          </div>
          
          <el-form-item>
            <el-button type="primary" size="large" @click="handleSave" :loading="loading">
              保存信息
            </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { updateResident, updateHealthRecord } from '@/api/resident'
import { getCurrentUser } from '@/api/auth'
import request from '@/utils/request'

const personalInfoFormRef = ref(null)
const loading = ref(false)

// 房间和床位数据
const roomList = ref([])
const availableBeds = ref([])
const loadingRooms = ref(false)
const loadingBeds = ref(false)

// 获取可用房间列表
const fetchAvailableRooms = async () => {
  loadingRooms.value = true
  try {
    // 先获取所有房间
    const response = await request.get('/rooms/all')
    if (response.data && response.data.success) {
      // 过滤出空闲或有空闲床位的房间
      const allRooms = response.data.data
      roomList.value = allRooms.map(room => ({
        roomId: room.id,
        roomNumber: room.roomNumber,
        bedCount: room.bedCount
      }))
    }
  } catch (error) {
    console.error('获取可用房间失败:', error)
    ElMessage.error('获取可用房间失败')
  } finally {
    loadingRooms.value = false
  }
}

// 将床位号转换为字母表示（如102-A→A，103-B→B等）
const convertBedNumberToLetter = (bedNumber) => {
  // 提取床位号中的字母部分（如102-A→A）
  const match = bedNumber.match(/[A-Za-z]+$/)
  if (match) {
    return match[0].toUpperCase()
  }
  // 如果没有字母部分，尝试从数字转换
  const num = parseInt(bedNumber.replace(/[^0-9]/g, ''))
  if (!isNaN(num)) {
    return String.fromCharCode(64 + num)
  }
  return bedNumber
}

// 根据房间号获取可用床位列表
const fetchAvailableBeds = async (roomNumber) => {
  loadingBeds.value = true
  try {
    const response = await request.get(`/beds/available-beds-by-number/${roomNumber}`)
    if (response.data && response.data.success) {
      // 过滤出有效的床位数据
      const validBeds = response.data.data.filter(bed => bed && bed.bedNumber)
      availableBeds.value = validBeds.map(bed => ({
        bedId: bed.bedId,
        bedNumber: bed.bedNumber,
        // 添加字母表示的床位号
        bedLetter: convertBedNumberToLetter(bed.bedNumber)
      }))
      
      // 如果没有可用床位，显示提示
      if (availableBeds.value.length === 0) {
        ElMessage.warning(`房间 ${roomNumber} 暂时没有可用床位`)
      }
    } else {
      ElMessage.warning(`获取房间 ${roomNumber} 的床位信息失败`)
    }
  } catch (error) {
    console.error('获取可用床位失败:', error)
    ElMessage.error('获取可用床位失败')
  } finally {
    loadingBeds.value = false
  }
}

// 个人信息表单
const personalInfoForm = reactive({
  name: '',
  idCard: '',
  gender: '',
  age: '',
  phone: '',
  emergencyContact: '',
  emergencyPhone: '',
  entryDate: '',
  roomNumber: '',
  bedNumber: '',
  height: '',
  weight: '',
  bloodType: '',
  medicalHistory: '',
  allergyHistory: '',
  healthStatus: ''
})

// 表单验证规则
const personalInfoRules = {
  name: [
    { required: true, message: '请输入老人姓名', trigger: 'blur' }
  ],
  idCard: [
    { required: true, message: '请输入身份证号', trigger: 'blur' }
  ],
  gender: [
    { required: true, message: '请选择性别', trigger: 'change' }
  ],
  age: [
    { required: true, message: '请输入年龄', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        const numValue = Number(value)
        if (isNaN(numValue) || numValue < 1 || numValue > 150) {
          callback(new Error('年龄必须在1-150之间'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' }
  ],
  emergencyContact: [
    { required: true, message: '请输入紧急联系人', trigger: 'blur' }
  ],
  emergencyPhone: [
    { required: true, message: '请输入紧急联系电话', trigger: 'blur' }
  ],
  entryDate: [
    { required: true, message: '请选择入住日期', trigger: 'change' }
  ],
  roomNumber: [
    { required: true, message: '请选择房间号', trigger: 'change' }
  ],
  bedNumber: [
    { required: true, message: '请选择床位号', trigger: 'change' }
  ]
}

// 处理房间变更
const handleRoomChange = (roomNumber) => {
  // 根据房间号动态获取可用床位
  fetchAvailableBeds(roomNumber)
  personalInfoForm.bedNumber = ''
}

// 处理身份证号输入，自动计算年龄
const handleIdCardInput = (value) => {
  if (value && value.length === 18) {
    try {
      // 从身份证号中提取出生日期（第7-14位，格式：YYYYMMDD）
      const birthDateStr = value.substring(6, 14)
      const birthYear = parseInt(birthDateStr.substring(0, 4))
      const birthMonth = parseInt(birthDateStr.substring(4, 6))
      const birthDay = parseInt(birthDateStr.substring(6, 8))
      
      // 获取当前日期
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth() + 1 // 月份从0开始，需要加1
      const currentDay = now.getDate()
      
      // 计算年龄
      let age = currentYear - birthYear
      
      // 如果当前月份小于出生月份，或者月份相同但日期小于出生日期，则年龄减1
      if (currentMonth < birthMonth || (currentMonth === birthMonth && currentDay < birthDay)) {
        age--
      }
      
      // 更新年龄
      personalInfoForm.age = age.toString()
    } catch (error) {
      console.error('计算年龄失败:', error)
    }
  }
}

// 保存信息
const handleSave = () => {
  personalInfoFormRef.value.validate((valid) => {
    if (valid) {
      loading.value = true
      
      // 先获取老人的id
      const phone = personalInfoForm.phone
      request.get('/resident/info', {
        params: { phone }
      })
      .then(infoResponse => {
        if (infoResponse.data && infoResponse.data.success) {
          // 获取老人信息，包括id
          const residentInfo = infoResponse.data.data
          
          // 准备保存数据
          const saveData = {
            id: residentInfo.id, // 添加id字段
            name: personalInfoForm.name,
            idCard: personalInfoForm.idCard,
            gender: personalInfoForm.gender,
            age: personalInfoForm.age,
            phone: personalInfoForm.phone,
            emergencyContact: personalInfoForm.emergencyContact,
            emergencyPhone: personalInfoForm.emergencyPhone,
            entryDate: personalInfoForm.entryDate,
            roomNumber: personalInfoForm.roomNumber,
            bedNumber: personalInfoForm.bedNumber,
            height: personalInfoForm.height,
            weight: personalInfoForm.weight,
            bloodType: personalInfoForm.bloodType,
            medicalHistory: personalInfoForm.medicalHistory,
            allergyHistory: personalInfoForm.allergyHistory,
            healthNotes: personalInfoForm.healthStatus // 使用healthNotes字段名，与后端一致
          }
          
          // 调用API保存数据，使用PUT请求
          request.put('/resident/update', saveData)
            .then(response => {
              if (response.data && response.data.success) {
                ElMessage.success('信息保存成功')
                
                // 保存到本地存储，以便下次加载
                localStorage.setItem('name', personalInfoForm.name)
                localStorage.setItem('idCard', personalInfoForm.idCard)
                localStorage.setItem('gender', personalInfoForm.gender)
                localStorage.setItem('age', personalInfoForm.age)
                localStorage.setItem('emergencyContact', personalInfoForm.emergencyContact)
                localStorage.setItem('emergencyPhone', personalInfoForm.emergencyPhone)
                localStorage.setItem('entryDate', personalInfoForm.entryDate)
                localStorage.setItem('roomNumber', personalInfoForm.roomNumber)
                localStorage.setItem('bedNumber', personalInfoForm.bedNumber)
                localStorage.setItem('height', personalInfoForm.height)
                localStorage.setItem('weight', personalInfoForm.weight)
                localStorage.setItem('bloodType', personalInfoForm.bloodType)
                localStorage.setItem('medicalHistory', personalInfoForm.medicalHistory)
                localStorage.setItem('allergyHistory', personalInfoForm.allergyHistory)
                localStorage.setItem('healthStatus', personalInfoForm.healthStatus)
              } else {
                ElMessage.error('保存失败：' + (response.data?.message || '未知错误'))
              }
            })
            .catch(error => {
              console.error('保存失败:', error)
              ElMessage.error('保存失败：' + (error.message || '网络错误'))
            })
        } else {
          ElMessage.error('获取老人信息失败，无法保存：' + (infoResponse.data?.message || '未知错误'))
        }
      })
      .catch(error => {
        console.error('获取老人信息失败:', error)
        ElMessage.error('获取老人信息失败：' + (error.message || '网络错误'))
      })
      .finally(() => {
        loading.value = false
      })
    }
  })
}

// 加载老人信息
const loadElderInfo = () => {
  // 从本地存储加载数据
  personalInfoForm.name = localStorage.getItem('name') || ''
  personalInfoForm.idCard = localStorage.getItem('idCard') || ''
  personalInfoForm.gender = localStorage.getItem('gender') || ''
  personalInfoForm.age = localStorage.getItem('age') || ''
  personalInfoForm.phone = localStorage.getItem('username') || ''
  personalInfoForm.emergencyContact = localStorage.getItem('emergencyContact') || ''
  personalInfoForm.emergencyPhone = localStorage.getItem('emergencyPhone') || ''
  personalInfoForm.entryDate = localStorage.getItem('entryDate') || ''
  personalInfoForm.roomNumber = localStorage.getItem('roomNumber') || ''
  personalInfoForm.bedNumber = localStorage.getItem('bedNumber') || ''
  personalInfoForm.height = localStorage.getItem('height') || ''
  personalInfoForm.weight = localStorage.getItem('weight') || ''
  personalInfoForm.bloodType = localStorage.getItem('bloodType') || ''
  personalInfoForm.medicalHistory = localStorage.getItem('medicalHistory') || ''
  personalInfoForm.allergyHistory = localStorage.getItem('allergyHistory') || ''
  personalInfoForm.healthStatus = localStorage.getItem('healthStatus') || ''
  
  // 尝试从后端获取老人详细信息
        const phone = localStorage.getItem('username')
        console.log('=== 开始获取老人信息 ===')
        console.log('尝试获取老人信息，手机号:', phone)
        console.log('本地存储中的所有数据:', {
          username: localStorage.getItem('username'),
          token: localStorage.getItem('token'),
          name: localStorage.getItem('name'),
          idCard: localStorage.getItem('idCard')
        })
        
        if (phone) {
          console.log('发送请求到后端:', '/resident/info', { phone })
          request.get('/resident/info', {
            params: { phone }
          }).then(res => {
            console.log('=== 获取老人信息响应 ===')
            console.log('响应状态码:', res.status)
            console.log('响应数据:', res.data)
            
            if (res.data && res.data.success) {
              const data = res.data.data
              console.log('=== 获取老人信息成功 ===')
              console.log('老人信息数据:', data)
              // 更新表单数据
              personalInfoForm.name = data.name || personalInfoForm.name
              personalInfoForm.idCard = data.idCard || personalInfoForm.idCard
              personalInfoForm.gender = data.gender || personalInfoForm.gender
              personalInfoForm.age = data.age || personalInfoForm.age
              personalInfoForm.phone = data.phone || personalInfoForm.phone
              personalInfoForm.emergencyContact = data.emergencyContact || personalInfoForm.emergencyContact
              personalInfoForm.emergencyPhone = data.emergencyPhone || personalInfoForm.emergencyPhone
              personalInfoForm.entryDate = data.entryDate || personalInfoForm.entryDate
              personalInfoForm.roomNumber = data.roomNumber || personalInfoForm.roomNumber
              personalInfoForm.bedNumber = data.bedNumber || personalInfoForm.bedNumber
              personalInfoForm.height = data.height || personalInfoForm.height
              personalInfoForm.weight = data.weight || personalInfoForm.weight
              personalInfoForm.bloodType = data.bloodType || personalInfoForm.bloodType
              personalInfoForm.medicalHistory = data.medicalHistory || personalInfoForm.medicalHistory
              personalInfoForm.allergyHistory = data.allergyHistory || personalInfoForm.allergyHistory
              personalInfoForm.healthStatus = data.healthStatus || personalInfoForm.healthStatus
              
              // 保存到本地存储，以便下次加载
              localStorage.setItem('name', personalInfoForm.name)
              localStorage.setItem('idCard', personalInfoForm.idCard)
              localStorage.setItem('gender', personalInfoForm.gender)
              localStorage.setItem('age', personalInfoForm.age)
              localStorage.setItem('emergencyContact', personalInfoForm.emergencyContact)
              localStorage.setItem('emergencyPhone', personalInfoForm.emergencyPhone)
              localStorage.setItem('entryDate', personalInfoForm.entryDate)
              localStorage.setItem('roomNumber', personalInfoForm.roomNumber)
              localStorage.setItem('bedNumber', personalInfoForm.bedNumber)
              localStorage.setItem('height', personalInfoForm.height)
              localStorage.setItem('weight', personalInfoForm.weight)
              localStorage.setItem('bloodType', personalInfoForm.bloodType)
              localStorage.setItem('medicalHistory', personalInfoForm.medicalHistory)
              localStorage.setItem('allergyHistory', personalInfoForm.allergyHistory)
              localStorage.setItem('healthStatus', personalInfoForm.healthStatus)
              
              console.log('=== 老人信息更新完成 ===')
            } else {
              console.error('=== 获取老人信息失败 ===')
              console.error('响应数据:', res.data)
              ElMessage.warning('获取老人信息失败: ' + (res.data?.message || '未知错误'))
            }
          }).catch(err => {
            console.error('=== 获取老人信息异常 ===')
            console.error('错误信息:', err.message)
            console.error('错误详情:', err.response)
            if (err.response) {
              console.error('响应状态码:', err.response.status)
              console.error('响应数据:', err.response.data)
            }
            ElMessage.error('获取老人信息失败: ' + (err.message || '网络错误'))
          })
        } else {
          console.error('=== 无法获取老人信息 ===')
          console.error('本地存储中没有用户名')
          ElMessage.warning('无法获取老人信息，本地存储中没有用户名')
        }
        console.log('=== 获取老人信息操作结束 ===')
}

onMounted(() => {
  // 加载老人信息
  loadElderInfo()
  
  // 获取可用房间列表
  fetchAvailableRooms()
  
  // 尝试从后端获取用户信息（如果有token）
  const token = localStorage.getItem('token')
  if (token) {
    getCurrentUser().then(res => {
      if (res.data && res.data.success) {
        const userData = res.data.data
        if (userData.name) {
          personalInfoForm.name = userData.name
        }
        if (userData.username) {
          personalInfoForm.phone = userData.username
        }
      }
    }).catch(err => {
      console.error('获取用户信息失败:', err)
    })
  }
})
</script>

<style scoped>
.profile-container {
  padding: 20px;
  max-width: 1000px;
  margin: 0 auto;
}

.profile-header {
  margin-bottom: 30px;
  text-align: center;
}

.profile-header h2 {
  font-size: 28px;
  font-weight: 600;
  color: #333;
  margin-bottom: 10px;
}

.profile-header p {
  font-size: 16px;
  color: #666;
  margin: 0;
}

.profile-card {
  margin-bottom: 30px;
}

.profile-content {
  padding: 20px 0;
}

.section-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 30px 0 20px 0;
  padding-bottom: 10px;
  border-bottom: 2px solid #7D9D86;
}

.form-row {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
}

.form-item {
  flex: 1;
}

.health-info-table {
  margin-bottom: 30px;
  overflow-x: auto;
}

.health-info-table .el-table {
  border-radius: 8px;
  overflow: hidden;
}

.health-info-table .el-table th {
  background-color: #f5f7fa;
  font-weight: 600;
  text-align: center;
}

.health-info-table .el-table td {
  vertical-align: middle;
}

@media (max-width: 768px) {
  .form-row {
    flex-direction: column;
  }
  
  .profile-container {
    padding: 10px;
  }
  
  .profile-header h2 {
    font-size: 24px;
  }
  
  .health-info-table {
    margin-bottom: 20px;
  }
}
</style>