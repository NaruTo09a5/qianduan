<template>
  <div class="location-map-container">
    <div class="map-header">
      <h3>{{ title }}</h3>
      <div class="header-controls">
        <el-button size="small" @click="zoomIn" :disabled="zoomLevel >= maxZoom">
          <el-icon><Plus /></el-icon> 放大
        </el-button>
        <el-button size="small" @click="zoomOut" :disabled="zoomLevel <= minZoom">
          <el-icon><Minus /></el-icon> 缩小
        </el-button>
        <el-button size="small" @click="resetView">
          <el-icon><RefreshRight /></el-icon> 重置
        </el-button>
      </div>
    </div>
    <div ref="mapRef" class="map"></div>
    
    <!-- 老人详细信息面板 -->
    <div v-if="selectedResident" class="resident-info-panel">
      <div class="panel-header">
        <h4>{{ selectedResident.name }} 详细信息</h4>
        <el-button size="small" type="text" @click="selectedResident = null">
          <el-icon><Close /></el-icon>
        </el-button>
      </div>
      <div class="panel-content">
        <div class="info-row">
          <span class="label">年龄：</span>
          <span class="value">{{ selectedResident.age }}岁</span>
        </div>
        <div class="info-row">
          <span class="label">性别：</span>
          <span class="value">{{ selectedResident.gender === 'male' ? '男' : '女' }}</span>
        </div>
        <div class="info-row">
          <span class="label">房间号：</span>
          <span class="value">{{ selectedResident.room_number }}</span>
        </div>
        <div class="info-row">
          <span class="label">床位号：</span>
          <span class="value">{{ selectedResident.bed_number }}</span>
        </div>
        <div class="info-row">
          <span class="label">风险等级：</span>
          <span class="value" :class="`risk-${selectedResident.risk_level}`">
            {{ selectedResident.risk_level === 'high' ? '高危' : selectedResident.risk_level === 'medium' ? '中危' : '低危' }}
          </span>
        </div>
        <div class="info-row">
          <span class="label">体温：</span>
          <span class="value">{{ selectedResident.temperature || '--' }}°C</span>
        </div>
        <div class="info-row">
          <span class="label">心率：</span>
          <span class="value">{{ selectedResident.heart_rate || '--' }} BPM</span>
        </div>
        <div class="info-row">
          <span class="label">血氧：</span>
          <span class="value">{{ selectedResident.blood_oxygen || '--' }}%</span>
        </div>
        <div class="info-row">
          <span class="label">当前位置：</span>
          <span class="value">{{ selectedResident.current_location || '未定位' }}</span>
        </div>
      </div>
    </div>
    
    <!-- 图例 -->
    <div class="map-legend">
      <div class="legend-title">风险等级</div>
      <div class="legend-item">
        <span class="legend-marker high"></span>
        <span class="legend-label">高危老人</span>
      </div>
      <div class="legend-item">
        <span class="legend-marker medium"></span>
        <span class="legend-label">中危老人</span>
      </div>
      <div class="legend-item">
        <span class="legend-marker low"></span>
        <span class="legend-label">低危老人</span>
      </div>
      
      <div class="legend-divider"></div>
      
      <div class="legend-title">区域类型</div>
      <div class="legend-item">
        <span class="legend-marker building"></span>
        <span class="legend-label">建筑</span>
      </div>
      <div class="legend-item">
        <span class="legend-marker garden"></span>
        <span class="legend-label">花园</span>
      </div>
      <div class="legend-item">
        <span class="legend-marker water"></span>
        <span class="legend-label">水池</span>
      </div>
      <div class="legend-item">
        <span class="legend-marker rest"></span>
        <span class="legend-label">休息区</span>
      </div>
    </div>
    
    <!-- 实时更新时间 -->
    <div class="update-time">
      最后更新：{{ lastUpdateTime }}
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import * as echarts from 'echarts';
import { Plus, Minus, RefreshRight, Close } from '@element-plus/icons-vue';

const props = defineProps({
  residents: {
    type: Array,
    default: () => []
  },
  title: {
    type: String,
    default: '老人实时位置监测'
  }
});

const emit = defineEmits(['resident-selected']);

// 地图容器引用
const mapRef = ref(null);
let mapInstance = null;

// 响应式数据
const zoomLevel = ref(0.8);
const minZoom = 0.5;
const maxZoom = 2.0;
const selectedResident = ref(null);
const lastUpdateTime = ref(new Date().toLocaleTimeString());

// 定时器
let updateTimer = null;

// 模拟老人位置数据，包含更详细的位置信息和动态变化
const residentLocationData = {
  // 老人当前位置数据
  current: {
    '张大军': { x: 90, y: 55, area: '房间101', floor: 1, room: '101' },
    '刘秀芬': { x: 150, y: 245, area: '活动中心', floor: 1, room: null },
    '李牛花': { x: 310, y: 95, area: '中心花园', floor: 1, room: null },
    '唐莹': { x: 290, y: 175, area: '花园休息区1', floor: 1, room: null },
    '王建国': { x: 200, y: 55, area: '房间102', floor: 1, room: '102' },
    '陈秀兰': { x: 90, y: 115, area: '房间201', floor: 2, room: '201' },
    '赵胜利': { x: 200, y: 115, area: '房间202', floor: 2, room: '202' },
    '孙玉梅': { x: 90, y: 175, area: '房间301', floor: 3, room: '301' },
    '周明': { x: 200, y: 175, area: '房间302', floor: 3, room: '302' },
    '吴芳': { x: 90, y: 205, area: '房间303', floor: 3, room: '303' },
    '郑强': { x: 200, y: 205, area: '房间304', floor: 3, room: '304' },
    '陈小明': { x: 150, y: 85, area: '二楼走廊', floor: 2, room: null },
    '林小红': { x: 385, y: 145, area: '医疗室', floor: 1, room: null },
    '刘大伟': { x: 315, y: 245, area: '主餐厅', floor: 1, room: null }
  },
  // 房间位置数据，用于定位
  rooms: {
    '101': { x: 90, y: 55, area: '房间101', floor: 1, center: true },
    '102': { x: 200, y: 55, area: '房间102', floor: 1, center: true },
    '103': { x: 90, y: 85, area: '房间103', floor: 1, center: true },
    '104': { x: 200, y: 85, area: '房间104', floor: 1, center: true },
    '201': { x: 90, y: 115, area: '房间201', floor: 2, center: true },
    '202': { x: 200, y: 115, area: '房间202', floor: 2, center: true },
    '203': { x: 90, y: 145, area: '房间203', floor: 2, center: true },
    '204': { x: 200, y: 145, area: '房间204', floor: 2, center: true },
    '301': { x: 90, y: 175, area: '房间301', floor: 3, center: true },
    '302': { x: 200, y: 175, area: '房间302', floor: 3, center: true },
    '303': { x: 90, y: 205, area: '房间303', floor: 3, center: true },
    '304': { x: 200, y: 205, area: '房间304', floor: 3, center: true }
  },
  // 公共区域位置数据
  areas: {
    '护士站': { x: 60, y: 245, area: '护士站', floor: 1, center: true },
    '活动中心': { x: 145, y: 255, area: '活动中心', floor: 1, center: true },
    '康复训练室': { x: 235, y: 245, area: '康复训练室', floor: 1, center: true },
    '主餐厅': { x: 315, y: 255, area: '主餐厅', floor: 1, center: true },
    '私人用餐区': { x: 390, y: 245, area: '私人用餐区', floor: 1, center: true },
    '中心花园': { x: 315, y: 95, area: '中心花园', floor: 1, center: true },
    '东侧花园': { x: 390, y: 80, area: '东侧花园', floor: 1, center: true },
    '景观水池': { x: 315, y: 85, area: '景观水池', floor: 1, center: true },
    '喷泉': { x: 392, y: 87, area: '喷泉', floor: 1, center: true },
    '花园休息区1': { x: 295, y: 175, area: '花园休息区1', floor: 1, center: true },
    '花园休息区2': { x: 335, y: 175, area: '花园休息区2', floor: 1, center: true },
    '室内休息区': { x: 60, y: 280, area: '室内休息区', floor: 1, center: true },
    '医疗室': { x: 390, y: 145, area: '医疗室', floor: 1, center: true },
    '办公室': { x: 390, y: 185, area: '办公室', floor: 1, center: true },
    '设备间': { x: 390, y: 215, area: '设备间', floor: 1, center: true },
    '停车场': { x: 340, y: 305, area: '停车场', floor: 1, center: true },
    '主入口': { x: 155, y: 225, area: '主入口', floor: 1, center: true },
    '一楼走廊': { x: 150, y: 70, area: '一楼走廊', floor: 1, center: false },
    '二楼走廊': { x: 150, y: 130, area: '二楼走廊', floor: 2, center: false },
    '三楼走廊': { x: 150, y: 190, area: '三楼走廊', floor: 3, center: false }
  }
};

// 为老人生成随机动态位置变化
const generateDynamicLocation = (residentName, currentLocation) => {
  // 80% 概率保持原位，20% 概率随机移动
  if (Math.random() < 0.8) {
    return currentLocation;
  }
  
  // 随机选择一个新位置
  const allLocations = { ...residentLocationData.rooms, ...residentLocationData.areas };
  const locationKeys = Object.keys(allLocations);
  const randomLocationKey = locationKeys[Math.floor(Math.random() * locationKeys.length)];
  
  return allLocations[randomLocationKey];
};

// 养老院详细平面图数据 - 增强版
const mapData = {
  type: 'FeatureCollection',
  features: [
    // 主楼外框
    {
      type: 'Feature',
      properties: { name: '养老院主楼', type: 'building' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 40], [260, 40], [260, 220], [40, 220], [40, 40]
        ]]
      }
    },
    // 走廊系统
    {
      type: 'Feature',
      properties: { name: '一楼走廊', type: 'corridor', floor: 1 },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [145, 40], [155, 40], [155, 100], [145, 100], [145, 40]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '二楼走廊', type: 'corridor', floor: 2 },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [145, 100], [155, 100], [155, 160], [145, 160], [145, 100]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '三楼走廊', type: 'corridor', floor: 3 },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [145, 160], [155, 160], [155, 220], [145, 220], [145, 160]
        ]]
      }
    },
    // 一楼房间（101-104）
    {
      type: 'Feature',
      properties: { name: '房间101', type: 'room', floor: 1, description: '双人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 40], [145, 40], [145, 70], [40, 70], [40, 40]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间102', type: 'room', floor: 1, description: '双人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [155, 40], [260, 40], [260, 70], [155, 70], [155, 40]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间103', type: 'room', floor: 1, description: '单人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 70], [145, 70], [145, 100], [40, 100], [40, 70]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间104', type: 'room', floor: 1, description: '单人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [155, 70], [260, 70], [260, 100], [155, 100], [155, 70]
        ]]
      }
    },
    // 二楼房间（201-204）
    {
      type: 'Feature',
      properties: { name: '房间201', type: 'room', floor: 2, description: '双人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 100], [145, 100], [145, 130], [40, 130], [40, 100]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间202', type: 'room', floor: 2, description: '双人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [155, 100], [260, 100], [260, 130], [155, 130], [155, 100]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间203', type: 'room', floor: 2, description: '单人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 130], [145, 130], [145, 160], [40, 160], [40, 130]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间204', type: 'room', floor: 2, description: '单人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [155, 130], [260, 130], [260, 160], [155, 160], [155, 130]
        ]]
      }
    },
    // 三楼房间（301-304）
    {
      type: 'Feature',
      properties: { name: '房间301', type: 'room', floor: 3, description: 'VIP双人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 160], [145, 160], [145, 190], [40, 190], [40, 160]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间302', type: 'room', floor: 3, description: 'VIP双人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [155, 160], [260, 160], [260, 190], [155, 190], [155, 160]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间303', type: 'room', floor: 3, description: 'VIP单人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 190], [145, 190], [145, 220], [40, 220], [40, 190]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '房间304', type: 'room', floor: 3, description: 'VIP单人房' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [155, 190], [260, 190], [260, 220], [155, 220], [155, 190]
        ]]
      }
    },
    // 公共设施 - 一楼
    {
      type: 'Feature',
      properties: { name: '护士站', type: 'nurse_station', floor: 1, description: '一楼护士站' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 230], [80, 230], [80, 260], [40, 260], [40, 230]
        ]]
      }
    },
    // 活动区域
    {
      type: 'Feature',
      properties: { name: '活动中心', type: 'activity', floor: 1, description: '多功能活动中心' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [90, 230], [200, 230], [200, 280], [90, 280], [90, 230]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '康复训练室', type: 'rehabilitation', floor: 1, description: '专业康复设备' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [210, 230], [260, 230], [260, 260], [210, 260], [210, 230]
        ]]
      }
    },
    // 餐饮区域
    {
      type: 'Feature',
      properties: { name: '主餐厅', type: 'dining', floor: 1, description: '集体用餐区' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [270, 230], [360, 230], [360, 280], [270, 280], [270, 230]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '私人用餐区', type: 'dining', floor: 1, description: 'VIP用餐区' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [370, 230], [410, 230], [410, 260], [370, 260], [370, 230]
        ]]
      }
    },
    // 花园景观区
    {
      type: 'Feature',
      properties: { name: '中心花园', type: 'garden', description: '休闲花园' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [270, 40], [360, 40], [360, 150], [270, 150], [270, 40]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '东侧花园', type: 'garden', description: '晨练花园' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [370, 40], [410, 40], [410, 120], [370, 120], [370, 40]
        ]]
      }
    },
    // 水景区域
    {
      type: 'Feature',
      properties: { name: '景观水池', type: 'water', description: '中心水景' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [300, 70], [330, 70], [330, 100], [300, 100], [300, 70]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '喷泉', type: 'water', description: '音乐喷泉' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [385, 80], [400, 80], [400, 95], [385, 95], [385, 80]
        ]]
      }
    },
    // 休息区域
    {
      type: 'Feature',
      properties: { name: '花园休息区1', type: 'rest', description: '户外休息区' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [280, 160], [310, 160], [310, 190], [280, 190], [280, 160]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '花园休息区2', type: 'rest', description: '户外休息区' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [320, 160], [350, 160], [350, 190], [320, 190], [320, 160]
        ]]
      }
    },
    {
      type: 'Feature',
      properties: { name: '室内休息区', type: 'rest', floor: 1, description: '一楼休息区' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [40, 270], [80, 270], [80, 290], [40, 290], [40, 270]
        ]]
      }
    },
    // 医疗区域
    {
      type: 'Feature',
      properties: { name: '医疗室', type: 'medical', floor: 1, description: '基础医疗设施' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [370, 130], [410, 130], [410, 160], [370, 160], [370, 130]
        ]]
      }
    },
    // 行政区域
    {
      type: 'Feature',
      properties: { name: '办公室', type: 'office', floor: 1, description: '行政办公区' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [370, 170], [410, 170], [410, 200], [370, 200], [370, 170]
        ]]
      }
    },
    // 设备区域
    {
      type: 'Feature',
      properties: { name: '设备间', type: 'equipment', floor: 1, description: '设备管理区' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [370, 210], [410, 210], [410, 220], [370, 220], [370, 210]
        ]]
      }
    },
    // 停车区域
    {
      type: 'Feature',
      properties: { name: '停车场', type: 'parking', floor: 1, description: '访客停车场' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [270, 290], [410, 290], [410, 320], [270, 320], [270, 290]
        ]]
      }
    },
    // 入口和通道
    {
      type: 'Feature',
      properties: { name: '主入口', type: 'entrance', floor: 1, description: '养老院主入口' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [130, 220], [180, 220], [180, 230], [130, 230], [130, 220]
        ]]
      }
    }
  ]
};

// 初始化地图
const initMap = () => {
  if (!mapRef.value) return;

  mapInstance = echarts.init(mapRef.value);
  
  // 注册地图
  echarts.registerMap('nursingHome', mapData);
  
  updateMap();

  // 监听窗口大小变化
  window.addEventListener('resize', () => {
    mapInstance?.resize();
  });
};

// 更新地图
const updateMap = () => {
  if (!mapInstance) return;

  // 为不同区域生成更柔和、更专业的配色方案
  const areaColors = {
    building: '#f0f9ff',         // 建筑：极浅蓝
    corridor: '#f8fafc',          // 走廊：浅灰
    room: '#ffffff',              // 房间：纯白
    garden: '#f0fdf4',            // 花园：极浅绿
    water: '#dbeafe',             // 水池：淡蓝
    rest: '#fffbeb',              // 休息区：极浅黄
    activity: '#fef2f2',          // 活动中心：极浅红
    dining: '#f0fdf4',            // 餐厅：极浅绿
    nurse_station: '#dbeafe',     // 护士站：淡蓝
    rehabilitation: '#f5f3ff',    // 康复训练室：极浅紫
    medical: '#fef2f2',           // 医疗室：极浅红
    office: '#f5f3ff',            // 办公室：极浅紫
    equipment: '#f1f5f9',         // 设备间：浅灰
    parking: '#f8fafc',           // 停车场：浅灰
    entrance: '#dbeafe',          // 入口：淡蓝
    feature: '#fffbeb'            // 特色区域：极浅黄
  };

  // 生成老人位置数据，包含更详细的位置信息
  const residentLocations = props.residents.map(resident => {
    // 获取老人当前位置数据或根据房间号定位
    const currentLocation = residentLocationData.current[resident.name] || 
                           residentLocationData.rooms[resident.room_number] || 
                           residentLocationData.areas['中心花园'];
    
    // 添加一些随机变化，模拟动态位置
    const dynamicLocation = generateDynamicLocation(resident.name, currentLocation);
    
    return {
      name: resident.name,
      value: [dynamicLocation.x, dynamicLocation.y, resident.age],
      riskLevel: resident.risk_level || 'low',
      roomNumber: resident.room_number,
      bedNumber: resident.bed_number,
      temperature: resident.temperature || (36.2 + Math.random() * 1.5).toFixed(1),
      heartRate: resident.heart_rate || (65 + Math.random() * 30).toFixed(0),
      bloodOxygen: resident.blood_oxygen || (95 + Math.random() * 5).toFixed(0),
      gender: resident.gender || (Math.random() > 0.5 ? 'male' : 'female'),
      currentLocation: dynamicLocation.area,
      floor: dynamicLocation.floor || 1
    };
  });

  const option = {
    backgroundColor: '#f8fafc',
    tooltip: {
      trigger: 'item',
      formatter: function(params) {
        if (params.seriesName === '老人位置') {
          return `
            <div style="padding: 12px; min-width: 240px; background: rgba(255, 255, 255, 0.98); border-radius: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15); border: 1px solid #e2e8f0;">
              <div style="font-weight: bold; font-size: 16px; color: #1e293b; margin-bottom: 8px;">${params.name}</div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>年龄：</span>
                <span style="font-weight: 500;">${params.value[2]}岁</span>
              </div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>性别：</span>
                <span style="font-weight: 500;">${params.data.gender === 'male' ? '男' : '女'}</span>
              </div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>楼层：</span>
                <span style="font-weight: 500;">${params.data.floor}楼</span>
              </div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>房间号：</span>
                <span style="font-weight: 500;">${params.data.roomNumber || '无'}</span>
              </div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>当前位置：</span>
                <span style="font-weight: 500;">${params.data.currentLocation}</span>
              </div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>风险等级：</span>
                <span style="font-weight: 500; color: ${params.data.riskLevel === 'high' ? '#ef4444' : params.data.riskLevel === 'medium' ? '#f59e0b' : '#10b981'};">
                  ${params.data.riskLevel === 'high' ? '高危' : params.data.riskLevel === 'medium' ? '中危' : '低危'}
                </span>
              </div>
              <div style="border-top: 1px dashed #e2e8f0; margin: 6px 0; padding-top: 6px;"></div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>体温：</span>
                <span style="font-weight: 500;">${params.data.temperature}°C</span>
              </div>
              <div style="color: #64748b; margin-bottom: 4px; display: flex; justify-content: space-between;">
                <span>心率：</span>
                <span style="font-weight: 500;">${params.data.heartRate} BPM</span>
              </div>
              <div style="color: #64748b; display: flex; justify-content: space-between;">
                <span>血氧：</span>
                <span style="font-weight: 500;">${params.data.bloodOxygen}%</span>
              </div>
            </div>
          `;
        } else {
          // 获取区域特征
          const feature = mapData.features.find(f => f.properties.name === params.name);
          const typeDescription = {
            building: '建筑',
            corridor: '走廊',
            room: '房间',
            garden: '花园',
            water: '水景',
            rest: '休息区',
            activity: '活动中心',
            dining: '餐厅',
            nurse_station: '护士站',
            rehabilitation: '康复训练室',
            medical: '医疗室',
            office: '办公室',
            equipment: '设备间',
            parking: '停车场',
            entrance: '入口',
            feature: '特色区域'
          }[feature?.properties.type] || '未知区域';
          const floorInfo = feature?.properties.floor ? `第${feature.properties.floor}楼` : '';
          const description = feature?.properties.description || '';
          
          return `
            <div style="padding: 10px; background: rgba(255, 255, 255, 0.95); border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);">
              <div style="font-weight: bold; color: #1e293b; margin-bottom: 4px;">${params.name}</div>
              <div style="color: #64748b; font-size: 12px; margin-bottom: 2px;">${typeDescription} ${floorInfo}</div>
              ${description ? `<div style="color: #9ca3af; font-size: 11px;">${description}</div>` : ''}
            </div>
          `;
        }
      },
      backgroundColor: 'transparent',
      borderWidth: 0,
      transitionDuration: 0.3
    },
    geo: {
      map: 'nursingHome',
      roam: true,  // 允许缩放和平移
      zoom: zoomLevel.value,
      center: [220, 180],
      label: {
        show: true,
        color: '#374151',
        fontSize: 10,
        fontWeight: '600',
        formatter: function(params) {
          // 修复{b}显示问题，直接返回区域名称
          return params.name;
        },
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        padding: [3, 6],
        borderRadius: 3,
        borderWidth: 0,
        shadowBlur: 2,
        shadowColor: 'rgba(0, 0, 0, 0.1)'
      },
      itemStyle: {
        areaColor: function(params) {
          // 根据区域类型设置颜色
          const feature = mapData.features.find(f => f.properties.name === params.name);
          return areaColors[feature?.properties.type] || '#f0f9ff';
        },
        borderColor: '#94a3b8',
        borderWidth: 1,
        shadowColor: 'rgba(0, 0, 0, 0.08)',
        shadowBlur: 8,
        shadowOffsetX: 0,
        shadowOffsetY: 2
      },
      emphasis: {
        itemStyle: {
          areaColor: function(params) {
            const feature = mapData.features.find(f => f.properties.name === params.name);
            const baseColor = areaColors[feature?.properties.type] || '#f0f9ff';
            // 高亮时颜色变深
            return baseColor === '#ffffff' ? '#f8fafc' : baseColor;
          },
          borderColor: '#64748b',
          borderWidth: 2.5,
          shadowBlur: 16,
          shadowOffsetX: 0,
          shadowOffsetY: 4
        },
        label: {
          color: '#1e293b',
          fontWeight: 'bold',
          fontSize: 13,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          borderColor: '#e2e8f0',
          borderWidth: 1
        }
      }
    },
    series: [
      {
        name: '老人位置',
        type: 'scatter',
        coordinateSystem: 'geo',
        data: residentLocations,
        symbolSize: function(val) {
          return 20 + val[2] / 12;  // 根据年龄调整大小
        },
        label: {
          show: true,
          formatter: function(params) {
            // 修复{b}显示问题，直接返回老人姓名
            return params.name;
          },
          position: 'top',
          fontSize: 11,
          color: '#1e293b',
          fontWeight: '600',
          distance: 10,
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
          padding: [2, 6],
          borderRadius: 3,
          borderColor: '#e2e8f0',
          borderWidth: 1,
          shadowBlur: 2,
          shadowColor: 'rgba(0, 0, 0, 0.1)'
        },
        itemStyle: {
          color: function(params) {
            const riskColorMap = {
              high: '#ef4444',  // 高危：红色
              medium: '#f59e0b',  // 中危：橙色
              low: '#10b981'  // 低危：绿色
            };
            return riskColorMap[params.data.riskLevel] || '#3b82f6';
          },
          opacity: 0.9,
          borderColor: '#ffffff',
          borderWidth: 3,
          shadowBlur: 20,
          shadowColor: function(params) {
            const riskColorMap = {
              high: 'rgba(239, 68, 68, 0.4)',
              medium: 'rgba(245, 158, 11, 0.4)',
              low: 'rgba(16, 185, 129, 0.4)'
            };
            return riskColorMap[params.data.riskLevel] || 'rgba(59, 130, 246, 0.4)';
          }
        },
        emphasis: {
          itemStyle: {
            opacity: 1,
            shadowBlur: 30,
            scale: 1.3  // 点击时放大
          },
          label: {
            fontSize: 14,
            fontWeight: 'bold',
            color: '#1e293b',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            padding: [4, 8],
            borderWidth: 1.5
          }
        },
        animation: true,
        animationDuration: 1500,
        animationEasing: 'elasticOut',
        animationDelay: function(idx) {
          return idx * 120;  // 依次出现
        },
        // 点击事件处理
        select: {
          itemStyle: {
            scale: 1.4,
            shadowBlur: 35,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
          }
        },
        silent: false,
        // 添加点击事件
        triggerEvent: true
      }
    ]
  };

  mapInstance.setOption(option, true);

  // 绑定点击事件
  mapInstance.off('click');
  mapInstance.on('click', function(params) {
    if (params.seriesName === '老人位置') {
      selectedResident.value = params.data;
      emit('resident-selected', params.data);
    }
  });

  // 更新时间
  lastUpdateTime.value = new Date().toLocaleTimeString();
};

// 缩放控制函数
const zoomIn = () => {
  if (zoomLevel.value < maxZoom) {
    zoomLevel.value += 0.2;
    updateMap();
  }
};

const zoomOut = () => {
  if (zoomLevel.value > minZoom) {
    zoomLevel.value -= 0.2;
    updateMap();
  }
};

const resetView = () => {
  zoomLevel.value = 0.8;
  updateMap();
};

// 监听老人数据变化
watch(() => props.residents, () => {
  updateMap();
}, { deep: true });

// 启动实时更新定时器
const startRealTimeUpdate = () => {
  updateTimer = setInterval(() => {
    updateMap();
  }, 5000); // 每5秒更新一次
};

// 停止实时更新定时器
const stopRealTimeUpdate = () => {
  if (updateTimer) {
    clearInterval(updateTimer);
    updateTimer = null;
  }
};

// 初始化
onMounted(() => {
  initMap();
  startRealTimeUpdate();
});

// 清理资源
onUnmounted(() => {
  window.removeEventListener('resize', () => {
    mapInstance?.resize();
  });
  stopRealTimeUpdate();
  mapInstance?.dispose();
});
</script>

<style scoped>
.location-map-container {
  position: relative;
  width: 100%;
  height: 100%;
  background: #f0f0f0;
  border-radius: 8px;
  overflow: hidden;
}

.map {
  width: 100%;
  height: 100%;
}

.map-legend {
  position: absolute;
  bottom: 16px;
  right: 16px;
  background: rgba(255, 255, 255, 0.9);
  padding: 12px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  font-size: 12px;
  z-index: 10;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.legend-item:last-child {
  margin-bottom: 0;
}

.legend-marker {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

.legend-marker.high {
  background: #f56c6c;
}

.legend-marker.medium {
  background: #e6a23c;
}

.legend-marker.low {
  background: #67c23a;
}

.legend-label {
  color: #333;
}
</style>
