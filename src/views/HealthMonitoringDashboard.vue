<template>
  <div class="health-dashboard-container">
    <Header />
    <div class="dashboard-content">
      <!-- 左侧老人列表 -->
      <div class="left-panel">
        <Panel height="100%">
          <PatientList 
            @select-patient="handleSelectPatient" 
            :residents="residents" 
          />
        </Panel>
      </div>
      
      <!-- 主内容区 -->
      <div class="main-panel">
        <!-- 第一行：体征仪表盘 -->
        <div class="row">
          <div class="col col-3">
            <Panel title="血氧饱和度" height="280px">
              <GaugeChart 
                :value="selectedPatient?.latestHealth.oxygen || 95" 
                label="血氧" 
                :min="70" 
                :max="100" 
                unit="%" 
              />
            </Panel>
          </div>
          <div class="col col-3">
            <Panel title="体温" height="280px" borderColor="#3ba272">
              <GaugeChart 
                :value="selectedPatient?.latestHealth.temp || 36.5" 
                label="体温" 
                :min="35" 
                :max="38" 
                unit="°C" 
                :color="['#52c41a', '#faad14', '#f5222d']"
              />
            </Panel>
          </div>
          <div class="col col-3">
            <Panel title="血压" height="280px" borderColor="#ee6666">
              <GaugeChart 
                :value="selectedPatient?.latestHealth.bp.systolic || 120" 
                label="收缩压" 
                :min="80" 
                :max="200" 
                unit="mmHg" 
                :color="['#52c41a', '#faad14', '#f5222d']"
              />
            </Panel>
          </div>
          <div class="col col-3">
            <Panel title="血糖" height="280px" borderColor="#fac858">
              <GaugeChart 
                :value="selectedPatient?.latestHealth.sugar.level || 5.5" 
                label="血糖" 
                :min="3" 
                :max="15" 
                unit="mmol/L" 
                :color="['#52c41a', '#faad14', '#f5222d']"
              />
            </Panel>
          </div>
        </div>
        
        <!-- 第二行：趋势图和健康评估 -->
        <div class="row">
          <div class="col col-8">
            <Panel title="体征趋势图" height="400px">
              <BioChart :data="historicalData" :patient-name="selectedPatient?.name" />
            </Panel>
          </div>
          <div class="col col-4">
            <Panel title="健康综合评估" height="400px">
              <RadarChart :data="radarData" :patient-name="selectedPatient?.name" />
            </Panel>
          </div>
        </div>
        
        <!-- 第三行：3D楼层和位置地图 -->
        <div class="row">
          <div class="col col-6">
            <Panel title="3D楼层可视化" height="500px">
              <BuildingScene :residents="residents" />
            </Panel>
          </div>
          <div class="col col-6">
            <Panel title="老人实时位置" height="500px">
              <LocationMap :residents="residents" />
            </Panel>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import Header from '../components/Layout/Header.vue';
import Panel from '../components/Layout/Panel.vue';
import PatientList from '../components/PatientList.vue';
import GaugeChart from '../components/Charts/GaugeChart.vue';
import BioChart from '../components/Charts/BioChart.vue';
import RadarChart from '../components/Charts/RadarChart.vue';
import BuildingScene from '../components/3D/BuildingScene.vue';
import LocationMap from '../components/GIS/LocationMap.vue';
import { getResidentList, getBloodPressureRecords, getBloodSugarRecords, getHeartRateRecords } from '../api/resident';
import { getTemperature, getBloodPressure, getBloodOxygen, getBloodSugar, getHeartRate, getSleep } from '../api/healthVisual';
import { useSocket } from '../hooks/useSocket';
import { useResize } from '../hooks/useResize';

// 大屏适配
useResize();

// 初始数据
const residents = ref([]);
const selectedPatient = ref(null);
const historicalData = ref([]);

// 获取初始数据
const loadInitialData = async () => {
  try {
    // 获取所有入住老人
    const response = await getResidentList({ status: '入住' });
    // 处理API返回数据，注意字段映射
    residents.value = ((response.data && response.data.data && response.data.data.list) || []).map(patient => ({
      ...patient,
      // 字段映射：驼峰命名转为下划线命名
      room_number: patient.roomNumber,
      bed_number: patient.bedNumber,
      // 确保每个老人都有入住状态字段
      status: patient.status || '入住',
      // 确保每个老人都有必要的字段
      latestHealth: patient.latestHealth || {
        bp: { systolic: 120, diastolic: 80 },
        hr: 75,
        oxygen: 98,
        temp: 36.5,
        sugar: { level: 5.5 }
      },
      // 确保每个老人都有风险等级
      risk_level: patient.risk_level || 'low'
    }));
    
    if (residents.value.length > 0) {
      selectedPatient.value = residents.value[0];
      // 获取选中老人的历史体征数据
      await loadHistoricalData(selectedPatient.value.actualId);
    }
  } catch (error) {
    console.error('获取在住老人数据失败:', error);
  }
};

// 获取老人历史体征数据
const loadHistoricalData = async (residentId) => {
  try {
    // 获取近7天的历史数据
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);
    
    console.log(`开始获取老人 ${residentId} 的历史体征数据`);
    
    // 并行请求所有体征数据，使用try-catch处理每个请求，避免一个失败导致全部失败
    const [bpResponse, sugarResponse, hrResponse, oxygenResponse, tempResponse, sleepResponse] = await Promise.all([
      getBloodPressure(residentId).catch(error => {
        console.error('获取血压数据失败:', error);
        console.error('血压API响应:', error.response);
        return { data: [] };
      }),
      getBloodSugar(residentId).catch(error => {
        console.error('获取血糖数据失败:', error);
        console.error('血糖API响应:', error.response);
        return { data: [] };
      }),
      getHeartRate(residentId).catch(error => {
        console.error('获取心率数据失败:', error);
        console.error('心率API响应:', error.response);
        return { data: [] };
      }),
      getBloodOxygen(residentId).catch(error => {
        console.error('获取血氧数据失败:', error);
        console.error('血氧API响应:', error.response);
        return { data: [] };
      }),
      getTemperature(residentId).catch(error => {
        console.error('获取体温数据失败:', error);
        console.error('体温API响应:', error.response);
        return { data: [] };
      }),
      getSleep(residentId).catch(error => {
        console.error('获取睡眠数据失败:', error);
        console.error('睡眠API响应:', error.response);
        return { data: [] };
      })
    ]);
    
    console.log('所有API请求完成，开始处理数据');
    
    // 合并不同类型的体征数据，根据实际API返回格式调整
    // 初始化日期映射
    const dateMap = new Map();
    console.log(dateMap);
    // 处理各项体征数据，按日期分组
    const processData = (dataArray, type) => {
      console.log(`处理${type}数据，响应：`, JSON.stringify(dataArray));
      if (!dataArray || !dataArray.data) {
        console.log(`没有${type}数据`);
        return;
      }
      // 处理不同的响应格式
      const records = Array.isArray(dataArray.data) ? dataArray.data : (dataArray.data.data || []);
      
      console.log(`${type}数据记录数：`, records.length);
      
      records.forEach(item => {
        console.log(`${type}数据项：`, JSON.stringify(item));
        // 处理不同的日期字段名
        const dateField = item.measure_time || item.create_time || item.record_time || item.date;
        if (!dateField) {
          console.log(`${type}数据项缺少日期字段`);
          return;
        }
        
        const dateObj = new Date(dateField);
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        const date = `${year}-${month}-${day}`;
        console.log(`${type}数据记录时间：`,date,JSON.stringify(item));
        if (!dateMap.has(date)) {
          dateMap.set(date, {
            date: date,
            bp: { systolic: 0, diastolic: 0 },
            sugar: 0,
            oxygen: 0,
            temp: 0,
            hr: 0,
            sleep: 0
          });
        }
        
        const dayData = dateMap.get(date);
        switch (type) {
          case 'bp':
            dayData.bp.systolic = item.systolic || item.bp?.systolic || 0;
            dayData.bp.diastolic = item.diastolic || item.bp?.diastolic || 0;
            break;
          case 'sugar':
            dayData.sugar = item.level || item.blood_sugar || item.sugar || 0;
            break;
          case 'hr':
            dayData.hr = item.rate || item.heart_rate || item.hr || 0;
            break;
          case 'oxygen':
            dayData.oxygen = item.oxygen_saturation || item.oxygen || 0;
            break;
          case 'temp':
            dayData.temp = item.temperature || item.temp || 0;
            break;
          case 'sleep':
            // 睡眠数据可能有不同的字段名和结构
            dayData.sleep = item.duration || item.sleep_duration || item.sleep || item.value || 0;
            break;
        }
        
        console.log(`更新${date}的${type}数据为：`, JSON.stringify(dayData));
      });
    };
    
    // 处理各项体征数据
    processData(bpResponse, 'bp');
    processData(sugarResponse, 'sugar');
    processData(hrResponse, 'hr');
    processData(oxygenResponse, 'oxygen');
    processData(tempResponse, 'temp');
    processData(sleepResponse, 'sleep');
    
    // 转换为数组并按日期排序
    const result = Array.from(dateMap.values())
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    
    console.log('处理完成的历史数据：', JSON.stringify(result));
    
    historicalData.value = result;
    if(result.length > 0){
      result[result.length - 1]
      selectedPatient.value.latestHealth = {
        bp: { systolic: result[result.length - 1].bp.systolic, diastolic: result[result.length - 1].bp.diastolic },
        sugar: result[result.length - 1].sugar,
        oxygen: result[result.length - 1].oxygen,
        temp: result[result.length - 1].temp,
        hr: result[result.length - 1].hr,
      }
      ;
    }
    console.log('更新选中老人数据11：', JSON.stringify(selectedPatient.value));
  } catch (error) {
    console.error('获取历史体征数据失败:', error);
    console.error('错误详情:', error.stack);
    historicalData.value = [];
  }
};

// 处理老人选择
const handleSelectPatient = async (patient) => {
  selectedPatient.value = patient;
  // 获取选中老人的历史体征数据
  await loadHistoricalData(patient.actualId);
};

// 雷达图数据计算
const radarData = computed(() => {
  
  if (!selectedPatient.value) {
    return {
      name: '健康评分',
      values: [80, 75, 85, 70, 90, 85]
    };
  }
  console.log(selectedPatient);
  // 获取最新健康数据
  const health = selectedPatient.value.latestHealth || {
    bp: { systolic: 120, diastolic: 80 },
    sugar: { level: 5.5 },
    oxygen: 98,
    temp: 36.5,
    hr: 75,
    sleep: { duration: 7.5, quality: '良' }
  };
  
  // 计算各项健康评分（详细）
  
  // 1. 血压评分：收缩压和舒张压的综合评分
  const bpScore = () => {
    const systolic = health.bp.systolic || 120;
    const diastolic = health.bp.diastolic || 80;
    let score = 0;
    if (systolic >= 90 && systolic <= 140 && diastolic >= 60 && diastolic <= 90) {
      score = 90;
      if (systolic >= 120 && systolic <= 130 && diastolic >= 80 && diastolic <= 85) {
        score = 95;
      }
    } else {
      score = 70;
    }
    return score;
  };
  
  // 2. 血糖评分：根据血糖水平计算
  const sugarScore = () => {
    const level = health.sugar.level || 5.5;
    if (level >= 3.9 && level <= 6.1) {
      return 95;
    } else if (level < 3.9) {
      return Math.max(0, 95 - (3.9 - level) * 20);
    } else if (level <= 7.0) {
      return Math.max(0, 95 - (level - 6.1) * 15);
    } else {
      return Math.max(0, 80 - (level - 7.0) * 20);
    }
  };
  
  // 3. 血氧评分：根据血氧饱和度计算
  const oxygenScore = () => {
    const saturation = health.oxygen || 98;
    if (saturation >= 95 && saturation <= 100) {
      return 95;
    } else if (saturation >= 90) {
      return Math.max(0, 95 - (95 - saturation) * 5);
    } else {
      return Math.max(0, 70 - (90 - saturation) * 5);
    }
  };
  
  // 4. 体温评分：根据体温计算
  const tempScore = () => {
    const temperature = health.temp || 36.5;
    if (temperature >= 36.0 && temperature <= 37.2) {
      return 95;
    } else if (temperature < 36.0) {
      return Math.max(0, 95 - (36.0 - temperature) * 50);
    } else if (temperature <= 38.0) {
      return Math.max(0, 95 - (temperature - 37.2) * 25);
    } else {
      return Math.max(0, 70 - (temperature - 38.0) * 30);
    }
  };
  
  // 5. 心率评分：根据心率计算
  const hrScore = () => {
    const rate = health.hr || 75;
    if (rate >= 60 && rate <= 100) {
      return 90;
    } else if (rate < 60) {
      return Math.max(0, 90 - (60 - rate) * 3);
    } else {
      return Math.max(0, 90 - (rate - 100) * 2);
    }
  };
  
  // 6. 睡眠质量评分：根据睡眠时长和质量计算
  const sleepScore = () => {
    const duration = health.sleep?.duration || 7.5;
    const quality = health.sleep?.quality || '良';
    
    // 睡眠时长评分
    let durationScore = 0;
    if (duration >= 7 && duration <= 9) {
      durationScore = 100;
    } else if (duration < 7) {
      durationScore = Math.max(0, 100 - (7 - duration) * 20);
    } else {
      durationScore = Math.max(0, 100 - (duration - 9) * 10);
    }
    
    // 睡眠质量评分
    const qualityMap = { '优': 100, '良': 80, '中': 60, '差': 40 };
    const qualityScore = qualityMap[quality] || 60;
    
    // 综合睡眠评分
    return (durationScore + qualityScore) / 2;
  };
  
  // 计算各项评分
  const bp = bpScore();
  const sugar = sugarScore();
  const oxygen = oxygenScore();
  const temp = tempScore();
  const hr = hrScore();
  const sleep = sleepScore();
  
  return {
    name: selectedPatient.value.name + '健康评分',
    values: [bp, sugar, oxygen, temp, hr, sleep]
  };
});

// 监听selectedPatient变化，自动更新历史数据
// watch(selectedPatient, (newPatient) => {
//   if (newPatient) {
//     loadHistoricalData(newPatient.actualId);
//   }
// });

// 监听selectedPatient.latestHealth变化，实时更新历史数据
// watch(() => selectedPatient.value?.latestHealth, (newHealth) => {
//   if (selectedPatient.value && newHealth) {
//     loadHistoricalData(selectedPatient.value.actualId);
//   }
// }, { deep: true });

// 集成WebSocket实时数据更新（如果后端支持）
// 注意：这里的WebSocket地址需要根据实际后端配置进行调整
let wsData = { isConnected: ref(false), realTimeData: ref([]) };

try {
  wsData = useSocket({
    url: 'ws://localhost:8990/ws', // WebSocket服务器地址
    initialData: residents.value
  });
  
  // 监听WebSocket数据变化，更新老人列表和历史数据
  watch(wsData.realTimeData, (newData) => {
    // 确保newData是数组
    if (Array.isArray(newData)) {
      // 更新所有老人数据，添加status字段
      residents.value = newData.map(patient => ({
        ...patient,
        // 字段映射：驼峰命名转为下划线命名
        room_number: patient.roomNumber,
        bed_number: patient.bedNumber,
        // 确保每个老人都有入住状态字段
        status: patient.status || '入住',
        // 确保每个老人都有必要的字段
        latestHealth: patient.latestHealth || {
          bp: { systolic: 120, diastolic: 80 },
          hr: 75,
          oxygen: 98,
          temp: 36.5,
          sugar: { level: 5.5 },
          sleep: { duration: 7.5 }
        },
        // 确保每个老人都有风险等级
        risk_level: patient.risk_level || 'low'
      }));
      
      // 如果当前选中的老人不在新列表中，选择第一个入住的老人
      if (selectedPatient.value) {
        // 查找当前选中的老人是否还在入住状态
        const updatedPatient = residents.value.find(p => p.id === selectedPatient.value.id && p.status === '入住');
        if (updatedPatient) {
          selectedPatient.value = updatedPatient;
          // 实时更新当前选中老人的历史体征数据
          loadHistoricalData(updatedPatient.actualId);
        } else {
          // 选择第一个入住的老人
          const firstInPatient = residents.value.find(p => p.status === '入住');
          if (firstInPatient) {
            selectedPatient.value = firstInPatient;
            loadHistoricalData(firstInPatient.actualId);
          } else {
            selectedPatient.value = null;
          }
        }
      } else {
        // 选择第一个入住的老人
        const firstInPatient = residents.value.find(p => p.status === '入住');
        if (firstInPatient) {
          selectedPatient.value = firstInPatient;
          loadHistoricalData(firstInPatient.actualId);
        }
      }
    }
  }, { deep: true });
} catch (error) {
  console.warn('WebSocket初始化失败，应用将继续使用静态数据:', error);
}

// 初始化
onMounted(() => {
  loadInitialData();
});
</script>

<style scoped>
.health-dashboard-container {
  width: 100%;
  height: 100vh;
  background: #333;
  overflow: hidden;
}

.dashboard-content {
  display: flex;
  height: calc(100vh - 60px);
  padding: 20px;
  gap: 20px;
  overflow: hidden;
}

.left-panel {
  width: 320px;
  height: 100%;
  overflow: hidden;
}

.main-panel {
  flex: 1;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 10px;
}

/* 自定义滚动条 */
.main-panel::-webkit-scrollbar {
  width: 8px;
}

.main-panel::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}

.main-panel::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 4px;
}

.main-panel::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.5);
}

.row {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  align-items: stretch;
}

.col {
  flex: 1;
  min-height: 0;
}

.col-2 { flex: 2; }
.col-3 { flex: 3; }
.col-4 { flex: 4; }
.col-6 { flex: 6; }
.col-8 { flex: 8; }
</style>
