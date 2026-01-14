<template>
  <div class="monitor-dashboard">
    <header class="dashboard-header">
      <div class="header-left">
        <div class="logo-mark">
          <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="header-title">
          <h1>健康监测可视化看板</h1>
        </div>
      </div>
      <div class="header-right">
        <div class="time-display">{{ currentTime }}</div>
        <div class="admin-identity">管理员</div>
        <div class="status-indicator">
          <span class="dot pulse"></span> 实时监测中
        </div>
      </div>
    </header>

    <div class="dashboard-grid">
      
      <aside class="grid-column left-column">
        <!-- 在住老人列表模块 -->
        <div class="glass-card resident-list-card">
          <div class="card-header">
            <span class="icon">👥</span> 在住老人列表
            <div class="dynamic-tags">
              <span class="tag">
                <el-tag type="success" size="small">{{ totalResidents }}</el-tag>
                总人数
              </span>
              <span class="tag">
                <el-tag type="danger" size="small">{{ highRiskCount }}</el-tag>
                高危
              </span>
            </div>
          </div>
          <div class="search-box">
            <el-input
              v-model="searchQuery"
              placeholder="搜索老人姓名或房间号"
              clearable
              size="small"
              class="resident-search"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
          </div>
          <div class="resident-list">
            <div
              v-for="resident in filteredResidents"
              :key="resident.id"
              class="resident-item"
              :class="{ active: currentResidentId === resident.id }"
              @click="selectResident(resident)"
            >
              <div class="resident-avatar">
                <img :src="resident.photo || '/avatar/default.png'" :alt="resident.name" />
                <div class="risk-indicator" :class="resident.risk_level"></div>
              </div>
              <div class="resident-info">
                <div class="info-main">
                  <h4 class="resident-name">{{ resident.name }}</h4>
                  <div class="resident-basic">
                    <span class="age">{{ resident.age }}岁</span>
                    <span class="gender">{{ resident.gender }}</span>
                  </div>
                </div>
                <div class="resident-detail">
                  <div class="room-info">
                    <el-icon><HomeFilled /></el-icon>
                    {{ resident.room_number }}-{{ resident.bed_number }}
                  </div>
                  <div class="health-brief">
                    <div class="health-item">
                      <span class="label">血压</span>
                      <span class="value">{{ resident.latestHealth?.bp?.systolic || 0 }}/{{ resident.latestHealth?.bp?.diastolic || 0 }}</span>
                    </div>
                    <div class="health-item">
                      <span class="label">心率</span>
                      <span class="value">{{ resident.latestHealth?.hr || 0 }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="no-data" v-if="filteredResidents.length === 0">暂无在住老人</div>
          </div>
        </div>
      </aside>

      <main class="grid-column center-column">
        <!-- 第一行：实时体征卡片模块 -->
        <div class="card-row">
          <div class="glass-card vitals-card">
            <div class="card-header">
              <span class="icon">💨</span> 血氧饱和度
            </div>
            <div class="vital-card-content">
              <div ref="oxygenGauge" class="echarts-gauge"></div>
              <div class="vital-value">{{ currentVitals.oxygen || 0 }}%</div>
            </div>
          </div>
          <div class="glass-card vitals-card">
            <div class="card-header">
              <span class="icon">🌡️</span> 体温
            </div>
            <div class="vital-card-content">
              <div ref="temperatureGauge" class="echarts-gauge"></div>
              <div class="vital-value">{{ currentVitals.temperature || 0 }}°C</div>
            </div>
          </div>
          <div class="glass-card vitals-card">
            <div class="card-header">
              <span class="icon">❤️</span> 收缩压
            </div>
            <div class="vital-card-content">
              <div ref="systolicGauge" class="echarts-gauge"></div>
              <div class="vital-value">{{ currentVitals.bp?.systolic || 0 }}mmHg</div>
            </div>
          </div>
          <div class="glass-card vitals-card">
            <div class="card-header">
              <span class="icon">🍬</span> 血糖
            </div>
            <div class="vital-card-content">
              <div ref="bloodSugarGauge" class="echarts-gauge"></div>
              <div class="vital-value">{{ currentVitals.sugar?.level || 0 }}mmol/L</div>
            </div>
          </div>
        </div>

        <!-- 第二行：体征趋势图和健康综合评估 -->
        <div class="card-row">
          <div class="glass-card trend-card">
            <div class="card-header">
              <h3>📈 近7天体征趋势</h3>
            </div>
            <div ref="trendChart" class="echarts-container trend-chart"></div>
          </div>
          <div class="glass-card assessment-card">
            <div class="card-header">
              <h3>📊 健康综合评估</h3>
            </div>
            <div ref="assessmentChart" class="echarts-container assessment-chart"></div>
          </div>
        </div>

        <!-- 第三行：3D楼层可视化和老人实时位置 -->
        <div class="card-row">
          <div class="glass-card building-card">
            <div class="card-header">
              <h3>🏢 3D楼层可视化</h3>
              <div class="building-controls">
                <el-button size="small" @click="switchFloor(1)">切换到1楼</el-button>
                <el-button size="small" @click="resetView">重置视角</el-button>
              </div>
            </div>
            <BuildingScene :residents="residents" />
          </div>
          <div class="glass-card map-card">
            <div class="card-absolute-header">
              <h3>📍 老人实时位置</h3>
              <div class="live-tag">LIVE</div>
            </div>
            <LocationMap :residents="residents" :title="'老人实时位置'" />
            <div class="grid-overlay"></div>
          </div>
        </div>
      </main>

      <aside class="grid-column right-column">
        <!-- 实时预警日志 -->
        <div class="glass-card log-card">
          <div class="card-header">
            <span class="icon">🔔</span> 实时预警日志
          </div>
          <ul class="log-stream" v-if="alerts.length > 0">
            <li v-for="(log, i) in alerts" :key="i" class="stream-item" :class="log.type">
              <div class="stream-time">{{ formatTime(log.time) }}</div>
              <div class="stream-line">
                <div class="dot"></div>
                <div class="line"></div>
              </div>
              <div class="stream-content">
                <div class="log-title">{{ log.title }}</div>
                <div class="log-desc">{{ log.description }}</div>
              </div>
            </li>
          </ul>
          <div class="no-data" v-else>暂无异常预警</div>
        </div>
      </aside>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue';
import * as echarts from 'echarts';
import request from '@/utils/request'; // 引入请求工具
import { ElMessage } from 'element-plus';
import { Search, HomeFilled } from '@element-plus/icons-vue';
import LocationMap from '@/components/GIS/LocationMap.vue'; // 引入位置地图组件
import BuildingScene from '@/components/3D/BuildingScene.vue'; // 引入3D楼层组件
import { getTemperature, getBloodPressure, getBloodOxygen, getBloodSugar, getHeartRate, getSleep } from '@/api/healthVisual'; // 引入健康可视化API
import { getResidentList } from '@/api/resident'; // 引入居民管理API

// --- 响应式数据 ---
const currentTime = ref(new Date().toLocaleString());
const loading = ref(false);
const residents = ref([]); // 居民列表
const currentResidentId = ref(null); // 当前选中的居民ID
const searchQuery = ref(''); // 搜索关键词

// 监测数据
const currentVitals = ref({ 
  heartRate: 0, 
  oxygen: 0, 
  temperature: 0,
  bp: { systolic: 0, diastolic: 0 },
  sugar: { level: 0 }
});
const trendData = ref([]);
const alerts = ref([]);
const healthAssessment = ref({
  name: '健康评分',
  values: [0, 0, 0, 0, 0, 0]
});

// 选中的居民对象
const currentResident = computed(() => {
  return residents.value.find(r => r.id === currentResidentId.value) || {};
});

// 计算属性：总人数
const totalResidents = computed(() => {
  return residents.value.length;
});

// 计算属性：高危人数
const highRiskCount = computed(() => {
  return residents.value.filter(r => r.risk_level === 'high').length;
});

// 计算属性：过滤后的居民列表
const filteredResidents = computed(() => {
  if (!searchQuery.value) {
    return residents.value;
  }
  const query = searchQuery.value.toLowerCase();
  return residents.value.filter(resident => {
    return (
      resident.name.toLowerCase().includes(query) ||
      resident.room_number.toLowerCase().includes(query) ||
      resident.bed_number.toLowerCase().includes(query)
    );
  });
});

// DOM Refs
const trendChart = ref(null);
const assessmentChart = ref(null);
const oxygenGauge = ref(null);
const temperatureGauge = ref(null);
const systolicGauge = ref(null);
const bloodSugarGauge = ref(null);

let timer = null;
let chartInstanceTrend = null;
let chartInstanceAssessment = null;
let chartInstanceOxygen = null;
let chartInstanceTemperature = null;
let chartInstanceSystolic = null;
let chartInstanceBloodSugar = null;

// --- API交互逻辑 ---

// 1. 获取居民列表
const loadResidents = async () => {
  try {
    const res = await getResidentList(); // 请求后端接口获取居民列表
    if (res.data && res.data.data && res.data.data.list) {
      // 处理API返回数据，添加必要的字段
      residents.value = res.data.data.list.map(patient => ({
        ...patient,
        // 字段映射：驼峰命名转为下划线命名
        room_number: patient.roomNumber,
        bed_number: patient.bedNumber,
        // 确保每个老人都有必要的字段
        latestHealth: patient.latestHealth || {
          bp: { systolic: 0, diastolic: 0 },
          hr: 0,
          oxygen: 0,
          temp: 0,
          sugar: { level: 0 }
        },
        // 确保每个老人都有风险等级
        risk_level: patient.risk_level || 'low',
        // 确保每个老人都有头像
        photo: patient.photo || '/avatar/default.png'
      }));
      // 如果有居民数据，选中第一个居民作为默认选中
      if (residents.value.length > 0) {
        currentResidentId.value = residents.value[0].id;
        loadResidentData(currentResidentId.value); // 加载该居民的健康数据
      }
    } else {
      console.error('未能正确返回居民数据');
    }
  } catch (error) {
    console.error('加载居民数据失败:', error);
    ElMessage.error('加载居民数据失败，请检查后端服务');
  }
};

// 2. 加载选中居民的所有数据
const loadResidentData = async (residentId) => {
  if (!residentId) return;
  loading.value = true;
  
  try {
    const id = residentId;
    
    // 并行请求所有数据接口
    await Promise.all([
      fetchVitals(id),
      fetchTrendData(id),
      fetchHealthAssessment(id),
      fetchAlerts()
    ]);
    
    // 更新图表
    updateVitalGauges();
    updateTrendChart();
    updateAssessmentChart();
    
    ElMessage.success('数据已更新');
  } catch (error) {
    console.error('加载数据失败', error);
    // 加载默认数据
    loadDefaultData(residentId);
    ElMessage.error('加载数据失败，请检查后端服务');
  } finally {
    loading.value = false;
  }
};

// 获取实时体征
const fetchVitals = async (id) => {
  try {
    // 使用新的API获取各项体征数据
    const [tempRes, bpRes, oxygenRes, sugarRes, hrRes] = await Promise.all([
      getTemperature(id),
      getBloodPressure(id),
      getBloodOxygen(id),
      getBloodSugar(id),
      getHeartRate(id)
    ]);
    
    // 处理数据，获取最新记录
    const getLatest = (res) => {
      if (!res || !res.data || !res.data.success) return null;
      // 处理不同的响应格式
      const dataArray = Array.isArray(res.data.data) ? res.data.data : [];
      if (dataArray.length === 0) return null;
      // 转换数值类型并按时间排序
      const processedData = dataArray.map(item => {
        const processed = { ...item };
        // 将数值字段转换为数字类型
        Object.keys(processed).forEach(key => {
          if (key !== 'measure_time' && key !== 'sleep_date' && typeof processed[key] === 'string') {
            processed[key] = parseFloat(processed[key]);
          }
        });
        return processed;
      });
      return processedData.sort((a, b) => new Date(b.measure_time) - new Date(a.measure_time))[0];
    };
    
    // 合并所有体征数据
    const tempData = getLatest(tempRes);
    const bpData = getLatest(bpRes);
    const oxygenData = getLatest(oxygenRes);
    const sugarData = getLatest(sugarRes);
    const hrData = getLatest(hrRes);
    
    // 映射字段名称以匹配前端期望的数据结构
    currentVitals.value = {
      heartRate: hrData?.rate || 0,
      oxygen: oxygenData?.oxygen_saturation || 0,
      temperature: tempData?.temperature || 0,
      bp: bpData || { systolic: 0, diastolic: 0 },
      sugar: sugarData || { level: 0 }
    };
    
    // 打印日志，方便调试
    console.log('实时体征数据获取成功:', currentVitals.value);
  } catch (error) {
    console.error('获取实时体征失败', error);
    ElMessage.error('获取实时体征数据失败，请检查网络连接或服务器状态');
    // 使用空值作为默认
    currentVitals.value = {
      heartRate: 0,
      oxygen: 0,
      temperature: 0,
      bp: { systolic: 0, diastolic: 0 },
      sugar: { level: 0 }
    };
  }
};

// 获取近7天体征趋势数据
const fetchTrendData = async (id) => {
  try {
    trendData.value = [];
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);
    
    // 使用新的API获取各项体征数据，包括睡眠数据
    const [bpRes, sugarRes, hrRes, oxygenRes, tempRes, sleepRes] = await Promise.all([
      getBloodPressure(id),
      getBloodSugar(id),
      getHeartRate(id),
      getBloodOxygen(id),
      getTemperature(id),
      getSleep(id)
    ]);
    
    // 处理各项数据，只保留近7天的记录
    const processData = (res, dateKey, valueKey) => {
      if (!res || !res.data || !res.data.success) return [];
      // 处理不同的响应格式
      const dataArray = Array.isArray(res.data.data) ? res.data.data : [];
      return dataArray
        .map(item => {
          const processed = { ...item };
          // 将数值字段转换为数字类型
          Object.keys(processed).forEach(key => {
            if (key !== 'measure_time' && key !== 'sleep_date' && typeof processed[key] === 'string') {
              processed[key] = parseFloat(processed[key]);
            }
          });
          return processed;
        })
        .filter(item => {
          const itemDate = new Date(item[dateKey]);
          return itemDate >= startDate && itemDate <= endDate;
        })
        .sort((a, b) => new Date(a[dateKey]) - new Date(b[dateKey]));
    };
    
    // 处理各项体征数据
    const bpData = processData(bpRes, 'measure_time', 'systolic');
    const sugarData = processData(sugarRes, 'measure_time', 'level');
    const hrData = processData(hrRes, 'measure_time', 'rate');
    const oxygenData = processData(oxygenRes, 'measure_time', 'oxygen_saturation');
    const tempData = processData(tempRes, 'measure_time', 'temperature');
    // 处理睡眠数据
    const sleepData = processData(sleepRes, 'measure_time', 'duration');
    
    // 合并所有数据到日期映射中
    const dateMap = new Map();
    
    // 初始化近7天的所有日期
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      dateMap.set(dateStr, {
        date: dateStr,
        bp: { systolic: 0, diastolic: 0 },
        hr: 0,
        oxygen: 0,
        temp: 0,
        sugar: 0,
        sleep: 0
      });
    }
    
    // 按日期分组处理各项数据
    const addDataToMap = (dataArray, type, dateKey) => {
      dataArray.forEach(item => {
        const date = new Date(item[dateKey]).toISOString().split('T')[0];
        if (dateMap.has(date)) {
          const dayData = dateMap.get(date);
          
          switch (type) {
            case 'bp':
              dayData.bp.systolic = item.systolic || dayData.bp.systolic;
              dayData.bp.diastolic = item.diastolic || dayData.bp.diastolic;
              break;
            case 'sugar':
              dayData.sugar = item.level || dayData.sugar;
              break;
            case 'hr':
              dayData.hr = item.rate || dayData.hr;
              break;
            case 'oxygen':
              dayData.oxygen = item.oxygen_saturation || dayData.oxygen;
              break;
            case 'temp':
              dayData.temp = item.temperature || dayData.temp;
              break;
            case 'sleep':
              dayData.sleep = item.duration || item.sleep_duration || item.sleep || dayData.sleep;
              break;
          }
        }
      });
    };
    
    addDataToMap(bpData, 'bp', 'measure_time');
    addDataToMap(sugarData, 'sugar', 'measure_time');
    addDataToMap(hrData, 'hr', 'measure_time');
    addDataToMap(oxygenData, 'oxygen', 'measure_time');
    addDataToMap(tempData, 'temp', 'measure_time');
    addDataToMap(sleepData, 'sleep', 'measure_time');
    
    // 转换为数组格式
    trendData.value = Array.from(dateMap.values()).sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // 打印日志，方便调试
    console.log('体征趋势数据获取成功:', trendData.value);
    
  } catch (error) {
    console.error('获取趋势数据失败', error);
    ElMessage.error('获取体征趋势数据失败，请检查网络连接或服务器状态');
    // 生成默认数据
    const defaultData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      defaultData.push({
        date: dateStr,
        bp: { systolic: 0, diastolic: 0 },
        hr: 0,
        oxygen: 0,
        temp: 0,
        sugar: 0,
        sleep: 0
      });
    }
    trendData.value = defaultData;
  }
};

// 获取健康综合评估数据
const fetchHealthAssessment = async (id) => {
  try {
    // 获取各项健康数据，计算健康评分
    const [bpRes, sugarRes, hrRes, oxygenRes, tempRes, sleepRes] = await Promise.all([
      getBloodPressure(id),
      getBloodSugar(id),
      getHeartRate(id),
      getBloodOxygen(id),
      getTemperature(id),
      getSleep(id)
    ]);
    
    // 计算各项健康评分（0-100分）
    const calculateScore = (value, normalRange) => {
      if (value === 0 || value === null || value === undefined || isNaN(value)) return 0;
      const { min, max } = normalRange;
      if (value >= min && value <= max) return 100;
      if (value < min) return Math.max(0, 100 - (min - value) * 10);
      return Math.max(0, 100 - (value - max) * 10);
    };
    
    // 获取最新记录
    const getLatestRecord = (res) => {
      if (!res || !res.data || !res.data.success) {
        return null;
      }
      // 处理不同的响应格式
      const dataArray = Array.isArray(res.data.data) ? res.data.data : [];
      if (dataArray.length === 0) return null;
      // 转换数值类型并按时间排序
      const processedData = dataArray.map(item => {
        const processed = { ...item };
        // 将数值字段转换为数字类型
        Object.keys(processed).forEach(key => {
          if (key !== 'measure_time' && key !== 'sleep_date' && typeof processed[key] === 'string') {
            processed[key] = parseFloat(processed[key]);
          }
        });
        return processed;
      });
      return processedData.sort((a, b) => new Date(b.measure_time) - new Date(a.measure_time))[0];
    };
    
    // 计算各项评分
    const latestBP = getLatestRecord(bpRes);
    const latestSugar = getLatestRecord(sugarRes);
    const latestHR = getLatestRecord(hrRes);
    const latestOxygen = getLatestRecord(oxygenRes);
    const latestTemp = getLatestRecord(tempRes);
    const latestSleep = getLatestRecord(sleepRes);
    
    // 血压评分（收缩压）
    const bpScore = latestBP ? calculateScore(latestBP.systolic, { min: 120, max: 140 }) : 0;
    // 血糖评分
    const sugarScore = latestSugar ? calculateScore(latestSugar.level, { min: 4.0, max: 7.0 }) : 0;
    // 血氧评分
    const oxygenScore = latestOxygen ? calculateScore(latestOxygen.oxygen_saturation, { min: 95, max: 100 }) : 0;
    // 体温评分
    const tempScore = latestTemp ? calculateScore(latestTemp.temperature, { min: 36.0, max: 37.0 }) : 0;
    // 心率评分
    const hrScore = latestHR ? calculateScore(latestHR.rate, { min: 60, max: 90 }) : 0;
    // 睡眠质量评分（根据睡眠时长和质量）
    let sleepScore = 0;
    if (latestSleep) {
      // 根据睡眠时长（理想7-8小时）
      const sleepDurationScore = latestSleep.sleep_duration ? calculateScore(latestSleep.sleep_duration, { min: 7.0, max: 8.0 }) : 0;
      // 根据睡眠质量（优=100, 良=80, 中=60, 差=40）
      const qualityMap = { '优': 100, '良': 80, '中': 60, '差': 40 };
      const qualityScore = latestSleep.sleep_quality ? (qualityMap[latestSleep.sleep_quality] || 0) : 0;
      sleepScore = (sleepDurationScore + qualityScore) / 2;
    }
    
    // 计算综合健康评分（平均值）
    const totalScore = (bpScore + sugarScore + oxygenScore + tempScore + hrScore + sleepScore) / 6;
    
    healthAssessment.value = {
      name: residents.value.find(r => r.id === id)?.name || '健康评分',
      values: [bpScore, sugarScore, oxygenScore, tempScore, hrScore, sleepScore],
      totalScore: totalScore.toFixed(1) // 保留一位小数
    };
    
    // 打印日志，方便调试
    console.log('健康综合评估数据获取成功:', healthAssessment.value);
    
  } catch (error) {
    console.error('获取健康评估失败', error);
    ElMessage.error('获取健康综合评估数据失败，请检查网络连接或服务器状态');
    // 使用默认值
    healthAssessment.value = {
      name: residents.value.find(r => r.id === id)?.name || '健康评分',
      values: [0, 0, 0, 0, 0, 0],
      totalScore: '0.0'
    };
  }
};

// 获取全局告警日志
const fetchAlerts = async () => {
  try {
    const res = await request.get('/health-monitoring/alerts');
    if (res.data && res.data.success) {
      alerts.value = res.data.data;
    } else {
      alerts.value = [];
    }
  } catch (error) {
    console.error('获取告警日志失败', error);
    alerts.value = [];
  }
};

// 选择居民
const selectResident = (resident) => {
  currentResidentId.value = resident.id;
  loadResidentData(resident.id);
};

// 加载默认数据
const loadDefaultData = (residentId) => {
  // 设置默认值
  currentVitals.value = {
    heartRate: 0,
    oxygen: 0,
    temperature: 0,
    bp: { systolic: 0, diastolic: 0 },
    sugar: { level: 0 }
  };
  
  // 清空趋势数据
  trendData.value = [];
  
  // 设置默认健康评估
  healthAssessment.value = {
    name: residents.value.find(r => r.id === residentId)?.name || '健康评分',
    values: [0, 0, 0, 0, 0, 0]
  };
  
  // 更新图表
  updateVitalGauges();
  updateTrendChart();
  updateAssessmentChart();
};

// --- ECharts 图表逻辑 ---

// 初始化/更新 实时体征仪表盘
const updateVitalGauges = () => {
  if (!oxygenGauge.value || !temperatureGauge.value || !systolicGauge.value || !bloodSugarGauge.value) return;

  // 血氧仪表盘
  if (!chartInstanceOxygen) chartInstanceOxygen = echarts.init(oxygenGauge.value);
  chartInstanceOxygen.setOption(getGaugeOption('血氧', currentVitals.value.oxygen || 95, '#10b981', 100));

  // 体温仪表盘
  if (!chartInstanceTemperature) chartInstanceTemperature = echarts.init(temperatureGauge.value);
  chartInstanceTemperature.setOption(getGaugeOption('体温', currentVitals.value.temperature || 36.5, '#3b82f6', 42));

  // 收缩压仪表盘
  if (!chartInstanceSystolic) chartInstanceSystolic = echarts.init(systolicGauge.value);
  chartInstanceSystolic.setOption(getGaugeOption('收缩压', currentVitals.value.bp?.systolic || 120, '#f43f5e', 200));

  // 血糖仪表盘
  if (!chartInstanceBloodSugar) chartInstanceBloodSugar = echarts.init(bloodSugarGauge.value);
  chartInstanceBloodSugar.setOption(getGaugeOption('血糖', currentVitals.value.sugar?.level || 5.5, '#fbbf24', 15));
};

const getGaugeOption = (title, value, color, maxVal) => ({
  series: [{
    type: 'gauge',
    startAngle: 90, endAngle: -270,
    min: maxVal === 42 ? 35 : 0, // 体温特殊处理
    max: maxVal,
    pointer: { show: false },
    progress: { show: true, overlap: false, roundCap: true, clip: false, itemStyle: { color: color } },
    axisLine: { lineStyle: { width: 8, color: [[1, 'rgba(255,255,255,0.1)']] } },
    splitLine: { show: false }, axisTick: { show: false }, axisLabel: { show: false },
    detail: { 
      valueAnimation: true, 
      fontSize: 24, 
      offsetCenter: [0, '0%'], 
      color: '#fff',
      formatter: '{value}'
    },
    data: [{ value: value }]
  }]
});

// 初始化/更新 体征趋势图
const updateTrendChart = () => {
  if (!trendChart.value) return;

  if (!chartInstanceTrend) chartInstanceTrend = echarts.init(trendChart.value);

  // 准备数据
  const dates = trendData.value.map(item => item.date);

  // 构建多体征趋势数据
  const series = [
    {
      name: '收缩压', type: 'line', smooth: true,
      data: trendData.value.map(item => item.bp?.systolic || 0),
      itemStyle: { color: '#f43f5e' },
      lineStyle: { width: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1, [{offset:0, color:'rgba(244,63,94,0.3)'}, {offset:1, color:'rgba(0,0,0,0)'}]) }
    },
    {
      name: '舒张压', type: 'line', smooth: true,
      data: trendData.value.map(item => item.bp?.diastolic || 0),
      itemStyle: { color: '#fbbf24' },
      lineStyle: { width: 2 }
    },
    {
      name: '心率', type: 'line', smooth: true,
      data: trendData.value.map(item => item.hr || 0),
      itemStyle: { color: '#3b82f6' },
      lineStyle: { width: 2 }
    },
    {
      name: '血糖', type: 'line', smooth: true,
      data: trendData.value.map(item => item.sugar || 0),
      itemStyle: { color: '#8b5cf6' },
      lineStyle: { width: 2 }
    },
    {
      name: '血氧', type: 'line', smooth: true,
      data: trendData.value.map(item => item.oxygen || 0),
      itemStyle: { color: '#10b981' },
      lineStyle: { width: 2 }
    },
    {
      name: '体温', type: 'line', smooth: true,
      data: trendData.value.map(item => item.temp || 0),
      itemStyle: { color: '#ec4899' },
      lineStyle: { width: 2 }
    },
    {
      name: '睡眠质量', type: 'line', smooth: true,
      data: trendData.value.map(item => item.sleep || 0),
      itemStyle: { color: '#14b8a6' },
      lineStyle: { width: 2 }
    }
  ];

  const option = {
    backgroundColor: 'transparent',
    tooltip: { 
      trigger: 'axis', 
      backgroundColor: 'rgba(15, 23, 42, 0.9)', 
      borderColor: '#334155', 
      textStyle: { color: '#f1f5f9' },
      alwaysShowContent: true,
      triggerOn: 'mousemove',
      enterable: true
    },
    legend: { 
      data: ['收缩压', '舒张压', '心率', '血糖', '血氧', '体温', '睡眠质量'], 
      textStyle: { color: '#94a3b8' }, 
      top: 0, 
      right: 0,
      type: 'scroll'
    },
    grid: { left: '10', right: '10', bottom: '0', top: '60', containLabel: true },
    xAxis: { 
      type: 'category', 
      boundaryGap: false, 
      data: dates, 
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#94a3b8' }
    },
    yAxis: { 
      type: 'value', 
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)', type: 'dashed' } },
      axisLabel: { color: '#64748b' }
    },
    series: series
  };
  
  chartInstanceTrend.setOption(option, true); // true 表示不合并，完全重绘
};

// 初始化/更新 健康综合评估雷达图
const updateAssessmentChart = () => {
  if (!assessmentChart.value) return;

  if (!chartInstanceAssessment) chartInstanceAssessment = echarts.init(assessmentChart.value);

  const residentName = residents.value.find(r => r.id === currentResidentId.value)?.name || '健康评分';
  const totalScore = healthAssessment.value.totalScore || '0.0';

  const option = {
    backgroundColor: 'transparent',
    title: {
      text: `${residentName}·综合健康评分: ${totalScore}`,
      left: 'center',
      top: '10',
      textStyle: {
        color: '#10b981',
        fontSize: 14,
        fontWeight: 'bold'
      }
    },
    tooltip: { 
      trigger: 'item',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: '#334155',
      textStyle: { color: '#f1f5f9' },
      formatter: '{b}: {c}分'
    },
    radar: {
      indicator: [
        { name: '血压', max: 100 },
        { name: '血糖', max: 100 },
        { name: '血氧', max: 100 },
        { name: '心率', max: 100 },
        { name: '体温', max: 100 },
        { name: '睡眠质量', max: 100 }
      ],
      radius: '70%',
      splitArea: { 
        show: true, 
        areaStyle: { 
          color: ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.1)'] 
        } 
      },
      axisLine: { 
        lineStyle: { 
          color: 'rgba(255,255,255,0.2)' 
        } 
      },
      splitLine: { 
        lineStyle: { 
          color: 'rgba(255,255,255,0.1)' 
        } 
      },
      name: {
        textStyle: {
          color: '#64748b',
          fontSize: 12
        }
      }
    },
    series: [{
      name: '健康评分',
      type: 'radar',
      data: [{
        value: healthAssessment.value.values,
        name: residentName,
        areaStyle: { 
          color: 'rgba(59, 130, 246, 0.3)' 
        },
        lineStyle: { 
          color: '#3b82f6', 
          width: 2 
        },
        itemStyle: { 
          color: '#3b82f6' 
        }
      }]
    }]
  };
  
  chartInstanceAssessment.setOption(option, true);
};

// 3D楼层可视化相关方法
const switchFloor = (floor) => {
  // 切换楼层逻辑，需要与BuildingScene组件通信
  console.log('切换到', floor, '楼');
};

const resetView = () => {
  // 重置视角逻辑，需要与BuildingScene组件通信
  console.log('重置视角');
};



// --- 工具函数 ---
const formatTime = (timeStr) => {
  if (!timeStr) return '--:--';
  const d = new Date(timeStr);
  return `${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
};

const formatTimeOnly = (timeStr) => {
    if (!timeStr) return '--:--';
    // 后端如果返回完整 ISO 字符串，尝试截取
    if (typeof timeStr === 'string' && timeStr.includes('T')) {
        const parts = timeStr.split('T')[1].split(':');
        return `${parts[0]}:${parts[1]}`;
    }
    // 简单时间格式直接返回
    return timeStr.substring(0, 5);
}

const handleResize = () => {
  [chartInstanceTrend, chartInstanceAssessment, chartInstanceOxygen, chartInstanceTemperature, chartInstanceSystolic, chartInstanceBloodSugar].forEach(c => c && c.resize());
};

// 定期刷新数据的定时器
let refreshTimer = null;

// --- 生命周期 ---
onMounted(() => {
  loadResidents(); // 启动数据加载链

  window.addEventListener('resize', handleResize);
  timer = setInterval(() => currentTime.value = new Date().toLocaleString(), 1000);
  
  // 定期刷新数据（5秒）
  refreshTimer = setInterval(() => {
    if (currentResidentId.value) {
      loadResidentData(currentResidentId.value);
    }
  }, 5000);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  clearInterval(timer);
  clearInterval(refreshTimer);
  [chartInstanceTrend, chartInstanceAssessment, chartInstanceOxygen, chartInstanceTemperature, chartInstanceSystolic, chartInstanceBloodSugar].forEach(c => c && c.dispose());
});
</script>

<style scoped>
/* --- 样式保持之前的 Modern Dashboard 风格，仅增加 input-label 样式 --- */
.monitor-dashboard {
  --bg-light: #f8fafc;
  --card-bg: rgba(255, 255, 255, 0.8);
  --card-border: rgba(0, 0, 0, 0.1);
  --text-main: #1e293b;
  --text-muted: #64748b;
  --accent-cyan: #06b6d4;
  --accent-blue: #3b82f6;
  --accent-red: #f43f5e;
  --accent-green: #10b981;
  --glass-blur: 12px;
  
  min-height: 100vh;
  background-color: var(--bg-light);
  background-image: 
    radial-gradient(circle at 10% 10%, rgba(6, 182, 212, 0.1), transparent 40%),
    radial-gradient(circle at 90% 90%, rgba(59, 130, 246, 0.1), transparent 40%);
  color: var(--text-main);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0 16px 16px 16px;
}

/* Header */
.dashboard-header {
  height: 50px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--card-border);
}
.header-left { display: flex; align-items: center; gap: 10px; }
.logo-mark { width: 28px; height: 28px; background: linear-gradient(135deg, var(--accent-blue), var(--accent-cyan)); color: white; border-radius: 6px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3); }
.header-title h1 { font-size: 18px; margin: 0; font-weight: 600; color: var(--text-main); }
.subtitle { font-size: 11px; color: var(--text-muted); opacity: 0.8; margin-left: 8px; }
.header-right { display: flex; align-items: center; gap: 16px; font-size: 13px; }
.status-indicator { display: flex; align-items: center; gap: 6px; color: var(--accent-green); background: rgba(16, 185, 129, 0.1); padding: 2px 8px; border-radius: 20px; font-size: 12px; border: 1px solid rgba(16, 185, 129, 0.2); }
.dot.pulse { width: 6px; height: 6px; background: currentColor; border-radius: 50%; animation: pulse 2s infinite; }
.time-display { font-family: monospace; color: var(--text-muted); font-size: 14px; }
@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
  70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
  100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}

/* Grid Layout */
.dashboard-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 240px 1fr 260px;
  gap: 16px;
  height: calc(100vh - 90px);
}
.grid-column { display: flex; flex-direction: column; gap: 16px; min-height: 0; }

/* Cards */
.glass-card {
  background: var(--card-bg);
  backdrop-filter: blur(var(--glass-blur));
  -webkit-backdrop-filter: blur(var(--glass-blur));
  border: 1px solid var(--card-border);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  position: relative;
  transition: all 0.2s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}
.glass-card:hover { border-color: rgba(0, 0, 0, 0.15); box-shadow: 0 8px 24px -8px rgba(0, 0, 0, 0.1); }
.card-header { font-size: 13px; font-weight: 600; color: var(--accent-blue); display: flex; align-items: center; gap: 6px; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
.card-header.transparent { position: absolute; top: 14px; left: 14px; z-index: 10; margin: 0; }

/* Control & Profile */
.input-label { font-size: 10px; color: var(--text-muted); margin-bottom: 4px; display: block; }
.modern-select { width: 100%; background: rgba(255,255,255,0.9); border: 1px solid var(--card-border); color: var(--text-main); padding: 6px 10px; border-radius: 6px; outline: none; font-size: 12px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); }
.modern-select:focus { border-color: var(--accent-blue); box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1); }
.control-row { margin-bottom: 10px; }
.refresh-btn { background: var(--accent-blue); border: none; padding: 8px; border-radius: 6px; color: white; font-weight: 500; cursor: pointer; font-size: 12px; width: 100%; margin-top: 4px; box-shadow: 0 2px 4px rgba(59, 130, 246, 0.2); transition: all 0.2s ease; }
.refresh-btn:hover:not(:disabled) { background: #2563eb; transform: translateY(-1px); box-shadow: 0 4px 8px rgba(59, 130, 246, 0.3); }
.refresh-btn:active:not(:disabled) { transform: translateY(0); }
.refresh-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.profile-body { display: flex; align-items: center; gap: 12px; }
.avatar-circle { width: 48px; height: 48px; border-radius: 50%; background: linear-gradient(135deg, var(--accent-blue), var(--accent-cyan)); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; color: white; box-shadow: 0 4px 10px rgba(6, 182, 212, 0.3); }
.avatar-section { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.risk-tag { font-size: 9px; padding: 1px 6px; border-radius: 8px; background: rgba(16, 185, 129, 0.2); color: var(--accent-green); }
.info-grid { flex: 1; display: grid; grid-template-columns: 1fr; gap: 6px; }
.info-item { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed rgba(255,255,255,0.05); padding-bottom: 2px; }
.info-item label { font-size: 10px; color: var(--text-muted); }
.info-item span { font-size: 12px; font-weight: 500; }
.highlight-cyan { color: var(--accent-cyan); }

/* Sleep */
.sleep-score { text-align: center; margin-bottom: 12px; }
.score-val { font-size: 32px; font-weight: 700; color: #a78bfa; line-height: 1; }
.score-val small { font-size: 12px; color: var(--text-muted); }
.score-label { display: block; font-size: 11px; color: var(--text-muted); margin-top: 2px; }
.bar-group { margin-bottom: 6px; }
.bar-info { display: flex; justify-content: space-between; font-size: 10px; color: var(--text-muted); margin-bottom: 2px; }
.progress-track { height: 4px; background: rgba(255,255,255,0.1); border-radius: 2px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 2px; }
.progress-fill.deep { background: #8b5cf6; }
.progress-fill.light { background: #60a5fa; }
.sleep-meta { font-size: 10px; color: var(--text-muted); text-align: center; margin-top: 8px; }

/* Center */
.map-card { flex: 2; overflow: hidden; padding: 0; border: 1px solid var(--card-border); background: white; }
.card-absolute-header { position: absolute; top: 14px; left: 14px; z-index: 10; display: flex; align-items: center; gap: 8px; background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(10px); padding: 6px 12px; border-radius: 8px; border: 1px solid var(--card-border); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); }
.card-absolute-header h3 { margin: 0; font-size: 15px; color: var(--text-main); }
.live-tag { background: var(--accent-red); color: white; font-size: 9px; padding: 2px 5px; border-radius: 3px; font-weight: bold; animation: pulse 2s infinite; box-shadow: 0 1px 3px rgba(244, 63, 94, 0.3); }
.echarts-container { width: 100%; height: 100%; }
.grid-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; background-image: linear-gradient(rgba(0,0,0,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.02) 1px, transparent 1px); background-size: 40px 40px; }
.trend-card { flex: 2; }
.trend-chart { width: 100%; height: 100%; min-height: 180px; }

/* Right */
.gauge-wrapper { display: flex; gap: 4px; justify-content: space-around; padding: 8px 0; }
.gauge-single { display: flex; flex-direction: column; align-items: center; width: 48%; }
.echarts-gauge { width: 100%; height: 90px; }
.gauge-meta { font-size: 11px; color: var(--text-muted); margin-top: -8px; }

/* 体征卡片样式 */
.vitals-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
}

.vital-card-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 10px 0;
  margin-top: 10px;
}

.echarts-gauge {
  width: 100%;
  height: 100px;
  margin-bottom: 15px;
  transform: translateY(15px); /* 下移仪表盘，调整为15px */
  display: block;
  margin-left: auto;
  margin-right: auto;
}

.vital-value {
  font-size: 24px;
  font-weight: bold;
  color: var(--text-main);
  margin-top: 10px;
  text-align: center;
  width: 100%;
  word-wrap: break-word;
  overflow: visible;
  white-space: normal;
}

.advice-content { display: flex; gap: 10px; font-size: 12px; line-height: 1.4; color: var(--text-main); }
.ai-avatar { width: 28px; height: 28px; background: linear-gradient(135deg, #ec4899, #8b5cf6); border-radius: 6px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 10px; color: white; box-shadow: 0 2px 8px rgba(139, 92, 246, 0.3); }
.ai-bubble { background: rgba(255,255,255,0.8); padding: 8px; border-radius: 0 10px 10px 10px; border: 1px solid var(--card-border); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05); }
.ai-bubble p { margin: 0; }

.log-card { flex: 1; min-height: 180px; display: flex; flex-direction: column; }
.log-stream { list-style: none; padding: 0; margin: 0; overflow-y: auto; flex: 1; }
.stream-item { display: flex; gap: 10px; padding-bottom: 12px; position: relative; }
.stream-time { font-family: monospace; font-size: 10px; color: var(--text-muted); min-width: 30px; text-align: right; padding-top: 2px; }
.stream-line { display: flex; flex-direction: column; align-items: center; width: 12px; }
.stream-line .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--card-border); z-index: 2; border: 1px solid #ffffff; }
.stream-line .line { width: 1px; flex: 1; background: var(--card-border); margin-top: -2px; }
.stream-content { font-size: 11px; color: var(--text-main); padding-top: 0; width: 100%; }
.log-title { font-weight: 600; color: #f43f5e; margin-bottom: 2px; }
.log-desc { color: var(--text-muted); font-size: 10px; }

.stream-item:last-child .stream-line .line { display: none; }
.stream-item.danger .dot { background: var(--accent-red); box-shadow: 0 0 6px rgba(244, 63, 94, 0.5); }
.no-data { text-align: center; color: var(--text-muted); font-size: 12px; padding: 20px; }

/* Scrollbar */
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: #f1f5f9; }
::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 2px; }
::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

/* Responsive */
@media (max-width: 1024px) {
  .dashboard-grid { grid-template-columns: 200px 1fr 220px; gap: 10px; }
}
@media (max-width: 768px) {
  .dashboard-grid { grid-template-columns: 1fr; height: auto; display: flex; flex-direction: column; }
  .map-card { min-height: 300px; }
  .monitor-dashboard { overflow-y: auto; }
}
</style>